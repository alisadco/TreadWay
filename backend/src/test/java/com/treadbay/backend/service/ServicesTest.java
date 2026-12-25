package com.treadbay.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.treadbay.backend.dto.CannedServiceDto;
import com.treadbay.backend.dto.CatalogRequest;
import com.treadbay.backend.dto.InventoryItemDto;
import com.treadbay.backend.dto.MessageRequest;
import com.treadbay.backend.model.CannedService;
import com.treadbay.backend.model.Customer;
import com.treadbay.backend.model.Message;
import com.treadbay.backend.model.Shop;
import com.treadbay.backend.repository.CustomerRepository;
import com.treadbay.backend.repository.InventoryRepository;
import com.treadbay.backend.repository.MessageRepository;
import com.treadbay.backend.repository.ShopRepository;
import jakarta.validation.Validation;
import java.math.BigDecimal;
import java.security.Principal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.client.RestClientException;

class ServicesTest {

    private final ShopAccess access = mock(ShopAccess.class);
    private final CustomerRepository customers = mock(CustomerRepository.class);
    private final MessageRepository messages = mock(MessageRepository.class);
    private final ReplyStore replies = mock(ReplyStore.class);
    private final TwilioClient twilio = mock(TwilioClient.class);
    private final MessageService messageService = new MessageService(messages, replies, customers, twilio, access);
    private final Principal principal = () -> "a@b.com";
    private final BigDecimal one = BigDecimal.ONE;

    private void customer(boolean consent) {
        Customer customer = new Customer();
        customer.setPhone("313-555-0100");
        customer.setSmsConsent(consent);
        when(customers.findByIdAndShopId(7L, 1L)).thenReturn(Optional.of(customer));
        when(twilio.configured()).thenReturn(true);
    }

    @Test
    void deletingInventoryIsLimitedToTheShop() {
        InventoryRepository inventory = mock(InventoryRepository.class);
        new InventoryService(inventory, access).delete(1L, 5L, principal);
        verify(access).requireMember(1L, principal);
        verify(inventory).deleteByIdAndShopId(5L, 1L);
    }

    @Test
    void savingServicesReplacesTheList() {
        Shop shop = new Shop();
        shop.getCannedServices().add(new CannedService("Old", "[]"));
        ShopRepository shops = mock(ShopRepository.class);
        when(shops.getReferenceById(1L)).thenReturn(shop);
        var catalog = new CatalogRequest(List.of(new CannedServiceDto(" Rotate ", "[]")));
        new CatalogService(shops, access).save(1L, catalog, principal);
        verify(access).requireMember(1L, principal);
        assertEquals(List.of(new CannedService("Rotate", "[]")), shop.getCannedServices());
    }

    @Test
    void negativePriceIsInvalid() {
        var item = new InventoryItemDto(null, "Tire", one.negate(), one, one, one, one);
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            assertFalse(factory.getValidator().validate(item).isEmpty());
        }
    }

    @Test
    void noTextWithoutConsent() {
        customer(false);
        assertEquals("The customer has not agreed to texts.",
            messageService.send(1L, 7L, new MessageRequest("hi"), principal));
        verify(twilio, never()).send(any(), any());
        verifyNoInteractions(messages);
    }

    @Test
    void sentTextsAreSaved() {
        customer(true);
        when(twilio.send("+13135550100", "hi")).thenReturn("SM1");
        assertEquals("", messageService.send(1L, 7L, new MessageRequest(" hi "), principal));
        var saved = ArgumentCaptor.forClass(Message.class);
        verify(messages).save(saved.capture());
        assertEquals("SM1", saved.getValue().getSid());
        assertFalse(saved.getValue().isInbound());
    }

    @Test
    void refusedTextsAreNotSaved() {
        customer(true);
        when(twilio.send(any(), any())).thenThrow(new RestClientException("no"));
        assertTrue(messageService.send(1L, 7L, new MessageRequest("hi"), principal).startsWith("Twilio did not accept"));
        verifyNoInteractions(messages);
    }

    @Test
    void onlyRepliesAfterTheFirstTextAreKeptAndDuplicatesAreIgnored() {
        customer(true);
        Instant first = Instant.parse("2026-01-01T00:00:00Z");
        when(messages.findFirstByShopIdAndPhoneAndInboundFalseOrderByCreatedAtAsc(1L, "+13135550100"))
            .thenReturn(Optional.of(new Message(1L, "+13135550100", false, "hi", "SM1", first)));
        when(twilio.repliesFrom("+13135550100")).thenReturn(List.of(
            new TwilioClient.Reply("old", "old", first.minusSeconds(1)),
            new TwilioClient.Reply("duplicate", "a", first.plusSeconds(1)),
            new TwilioClient.Reply("new", "b", first.plusSeconds(2))));
        doThrow(new DataIntegrityViolationException("sid")).when(replies)
            .saveIfNew(argThat(m -> m != null && m.getSid().equals("duplicate")));
        assertEquals("", messageService.conversation(1L, 7L, principal).warning());
        var saved = ArgumentCaptor.forClass(Message.class);
        verify(replies, times(2)).saveIfNew(saved.capture());
        assertEquals(List.of("duplicate", "new"), saved.getAllValues().stream().map(Message::getSid).toList());
    }
}
