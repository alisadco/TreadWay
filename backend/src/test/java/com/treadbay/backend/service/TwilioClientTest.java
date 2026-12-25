package com.treadbay.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/** Talks to a pretend Twilio, so nothing is sent. */
class TwilioClientTest {

    private final TwilioClient twilio = new TwilioClient("AC1", "token", "+15550001111");
    private final RestClient.Builder builder = RestClient.builder().baseUrl("https://twilio.test");
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

    TwilioClientTest() {
        ReflectionTestUtils.setField(twilio, "http", builder.build());
    }

    @Test
    void needsAllThreeSettings() {
        assertTrue(twilio.configured());
        assertFalse(new TwilioClient("", "token", "+1").configured());
        assertFalse(new TwilioClient("AC1", "", "+1").configured());
        assertFalse(new TwilioClient("AC1", "token", "").configured());
    }

    @Test
    void sendsAText() {
        server.expect(requestTo("https://twilio.test/AC1/Messages.json")).andExpect(method(HttpMethod.POST))
            .andExpect(header("Authorization", "Basic QUMxOnRva2Vu"))
            .andExpect(content().formDataContains(Map.of("From", "+15550001111", "To", "+13135550101", "Body", "hi")))
            .andRespond(withSuccess("{\"sid\":\"SM1\"}", MediaType.APPLICATION_JSON));
        assertEquals("SM1", twilio.send("+13135550101", "hi"));
        server.verify();
    }

    @Test
    void readsReplies() {
        server.expect(method(HttpMethod.GET)).andExpect(queryParam("PageSize", "50")).andRespond(withSuccess(
            "{\"messages\":[{\"sid\":\"SM2\",\"body\":\"ok\",\"date_created\":\"Thu, 01 Jan 2026 05:00:00 +0000\"}]}",
            MediaType.APPLICATION_JSON));
        assertEquals(List.of(new TwilioClient.Reply("SM2", "ok", Instant.parse("2026-01-01T05:00:00Z"))),
            twilio.repliesFrom("+13135550101"));
    }
}
