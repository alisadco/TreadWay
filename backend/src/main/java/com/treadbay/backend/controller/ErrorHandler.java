package com.treadbay.backend.controller;

import com.treadbay.backend.dto.ErrorResponse;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.server.ResponseStatusException;

/** Turns refused requests into messages people can read. */
@RestControllerAdvice
public class ErrorHandler {

    // a field in the request body broke a rule
    @ExceptionHandler
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse invalidBody(MethodArgumentNotValidException e) {
        Map<String, String> fields = new TreeMap<>();
        for (FieldError error : e.getFieldErrors()) {
            fields.putIfAbsent(error.getField(), sentence(error.getField(), error.getDefaultMessage()));
        }
        return invalid(fields);
    }

    // something in the URL, such as a search, broke a rule
    @ExceptionHandler
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse invalidParameter(HandlerMethodValidationException e) {
        Map<String, String> fields = new TreeMap<>();
        e.getParameterValidationResults().forEach(result -> {
            String name = result.getMethodParameter().getParameterName();
            fields.put(name, sentence("search", result.getResolvableErrors().getFirst().getDefaultMessage()));
        });
        return invalid(fields);
    }

    @ExceptionHandler
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse unreadable(HttpMessageNotReadableException e) {
        return new ErrorResponse("The request could not be read. Check that numbers are numbers.", Map.of());
    }

    // thrown by the services
    @ExceptionHandler
    public ResponseEntity<ErrorResponse> refused(ResponseStatusException e) {
        String message = e.getReason() == null ? "" : e.getReason();
        return ResponseEntity.status(e.getStatusCode()).body(new ErrorResponse(message, Map.of()));
    }

    private ErrorResponse invalid(Map<String, String> fields) {
        return new ErrorResponse(String.join(" ", fields.values()), fields);
    }

    // "services[0].taxRate" and "is required" become "Tax rate is required."
    // messages that start with a capital letter are already whole sentences
    private String sentence(String path, String message) {
        if (Character.isUpperCase(message.charAt(0))) return message + ".";
        String field = path.substring(path.lastIndexOf('.') + 1).replaceAll("\\[\\d+]", "");
        String words = field.replaceAll("([A-Z])", " $1").toLowerCase();
        return Character.toUpperCase(words.charAt(0)) + words.substring(1) + " " + message + ".";
    }
}
