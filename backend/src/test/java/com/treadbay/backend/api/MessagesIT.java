package com.treadbay.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.treadbay.backend.service.TwilioClient.Reply;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class MessagesIT extends ApiTest {

    @Test
    void holdsAConversation() throws Exception {
        String customer = shop + "/customers/" + addCustomer("Ann", "3135550101");
        String sid = UUID.randomUUID().toString().substring(0, 30);
        when(twilio.configured()).thenReturn(true);
        when(twilio.send(any(), any())).thenReturn("out" + sid);

        assertEquals("The customer has not agreed to texts.",
            send(200, customer + "/messages", Map.of("body", "hi")).get("error").stringValue());
        send(204, customer + "/consent", Map.of("agreed", true));
        assertEquals("", send(200, customer + "/messages", Map.of("body", "hi")).get("error").stringValue());

        when(twilio.repliesFrom("+13135550101"))
            .thenReturn(List.of(new Reply("in" + sid, "thanks", Instant.now().plusSeconds(60))));
        read(200, customer + "/messages");
        var conversation = read(200, customer + "/messages"); // looking twice doesn't save the reply twice
        assertEquals(2, conversation.get("messages").size());
        assertEquals("thanks", conversation.get("messages").get(1).get("body").stringValue());
        assertTrue(conversation.get("consent").asBoolean());
        read(404, shop + "/customers/999999/messages");
    }
}
