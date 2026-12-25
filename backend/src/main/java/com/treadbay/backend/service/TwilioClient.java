package com.treadbay.backend.service;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;

/**
 * The only class that talks to Twilio.
 * Its methods throw RestClientException when Twilio refuses or can't be reached.
 */
@Component
public class TwilioClient {

    public record Reply(String sid, String body, Instant sentAt) {}

    private final RestClient http = RestClient.create("https://api.twilio.com/2010-04-01/Accounts");
    private final String sid;
    private final String token;
    private final String from;

    // set these as environment variables; never put them in the code
    public TwilioClient(@Value("${TWILIO_ACCOUNT_SID:}") String sid, @Value("${TWILIO_AUTH_TOKEN:}") String token,
            @Value("${TWILIO_FROM_NUMBER:}") String from) {
        this.sid = sid;
        this.token = token;
        this.from = from;
    }

    public boolean configured() {
        return !sid.isBlank() && !token.isBlank() && !from.isBlank();
    }

    /** Sends a text and returns Twilio's id for it. */
    public String send(String phone, String body) {
        var form = new LinkedMultiValueMap<String, String>();
        form.add("From", from);
        form.add("To", phone);
        form.add("Body", body);
        Map<?, ?> sent = http.post().uri("/{sid}/Messages.json", sid)
            .headers(h -> h.setBasicAuth(sid, token))
            .contentType(MediaType.APPLICATION_FORM_URLENCODED)
            .body(form).retrieve().body(Map.class);
        return (String) sent.get("sid");
    }

    /** The latest texts sent from this phone to the shop's number. */
    public List<Reply> repliesFrom(String phone) {
        Map<?, ?> page = http.get().uri("/{sid}/Messages.json?From={from}&To={to}&PageSize=50", sid, phone, from)
            .headers(h -> h.setBasicAuth(sid, token)).retrieve().body(Map.class);
        return ((List<?>) page.get("messages")).stream().map(item -> toReply((Map<?, ?>) item)).toList();
    }

    private Reply toReply(Map<?, ?> message) {
        String date = (String) message.get("date_created");
        return new Reply((String) message.get("sid"), (String) message.get("body"),
            OffsetDateTime.parse(date, DateTimeFormatter.RFC_1123_DATE_TIME).toInstant());
    }
}
