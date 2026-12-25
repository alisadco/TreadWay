package com.treadbay.backend.service;

import com.treadbay.backend.dto.ConsentRequest;
import com.treadbay.backend.dto.ConversationResponse;
import com.treadbay.backend.dto.MessageRequest;
import com.treadbay.backend.dto.MessageResponse;
import com.treadbay.backend.model.Customer;
import com.treadbay.backend.model.Message;
import com.treadbay.backend.repository.CustomerRepository;
import com.treadbay.backend.repository.MessageRepository;
import java.security.Principal;
import java.time.Instant;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;

// not transactional as a whole: a database transaction shouldn't stay open while waiting for Twilio
@Service
public class MessageService {

    private static final int MAX_BODY = 1600;

    private final MessageRepository messages;
    private final ReplyStore replies;
    private final CustomerRepository customers;
    private final TwilioClient twilio;
    private final ShopAccess access;

    public MessageService(MessageRepository messages, ReplyStore replies, CustomerRepository customers,
            TwilioClient twilio, ShopAccess access) {
        this.messages = messages;
        this.replies = replies;
        this.customers = customers;
        this.twilio = twilio;
        this.access = access;
    }

    public ConversationResponse conversation(Long shopId, Long customerId, Principal principal) {
        Customer customer = findCustomer(shopId, customerId, principal);
        String phone = e164(customer.getPhone());
        String warning = "";
        if (twilio.configured() && phone != null) {
            try {
                fetchReplies(shopId, phone);
            } catch (RestClientException e) {
                warning = "Could not check Twilio for replies.";
            }
        }
        List<MessageResponse> history = messages.findByShopIdAndPhoneOrderByCreatedAtAscIdAsc(shopId, phone)
            .stream().map(MessageResponse::from).toList();
        return new ConversationResponse(history, customer.isSmsConsent(), twilio.configured(), warning);
    }

    @Transactional
    public void setConsent(Long shopId, Long customerId, ConsentRequest request, Principal principal) {
        findCustomer(shopId, customerId, principal).setSmsConsent(request.agreed());
    }

    /** Returns what went wrong, in words the chat can show, or "" when the text was sent. */
    public String send(Long shopId, Long customerId, MessageRequest request, Principal principal) {
        Customer customer = findCustomer(shopId, customerId, principal);
        String phone = e164(customer.getPhone());
        if (!twilio.configured()) return "Twilio is not set up on the server.";
        if (phone == null) return "This customer needs a 10-digit US or Canadian phone number.";
        if (!customer.isSmsConsent()) return "The customer has not agreed to texts.";
        String body = request.body().trim();
        try {
            String sid = twilio.send(phone, body);
            messages.save(new Message(shopId, phone, false, body, sid, Instant.now()));
            return "";
        } catch (RestClientException e) {
            return "Twilio did not accept the message. Check the Twilio console; the customer may have replied STOP.";
        }
    }

    // only replies that arrived after this shop first texted the number
    private void fetchReplies(Long shopId, String phone) {
        Instant first = messages.findFirstByShopIdAndPhoneAndInboundFalseOrderByCreatedAtAsc(shopId, phone)
            .map(Message::getCreatedAt).orElse(null);
        if (first == null) return;
        for (TwilioClient.Reply reply : twilio.repliesFrom(phone)) {
            if (reply.sentAt().isBefore(first)) continue;
            try {
                replies.saveIfNew(new Message(shopId, phone, true, shorten(reply.body()), reply.sid(), reply.sentAt()));
            } catch (DataIntegrityViolationException e) {
                // someone else viewing the chat saved the same reply first
            }
        }
    }

    // counts whole characters, as the database does, so an emoji is never cut in half
    private String shorten(String body) {
        if (body.codePointCount(0, body.length()) <= MAX_BODY) return body;
        return body.substring(0, body.offsetByCodePoints(0, MAX_BODY));
    }

    private String e164(String phone) {
        String digits = phone == null ? "" : phone.replaceAll("\\D", "");
        if (digits.length() == 10) return "+1" + digits;
        return digits.length() == 11 && digits.startsWith("1") ? "+" + digits : null;
    }

    private Customer findCustomer(Long shopId, Long customerId, Principal principal) {
        access.requireMember(shopId, principal);
        return customers.findByIdAndShopId(customerId, shopId)
            .orElseThrow(Errors::notFound);
    }
}
