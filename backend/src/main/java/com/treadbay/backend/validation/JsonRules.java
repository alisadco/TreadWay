package com.treadbay.backend.validation;

import jakarta.validation.ConstraintValidatorContext;
import java.math.BigDecimal;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Helpers for checking fields that hold JSON text. */
final class JsonRules {

    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    private JsonRules() {}

    /** Returns null when the text isn't JSON. */
    static JsonNode parse(String json) {
        try {
            return MAPPER.readTree(json);
        } catch (JacksonException e) {
            return null;
        }
    }

    static boolean isNumberUpTo(JsonNode value, BigDecimal max) {
        return value != null && value.isNumber() && value.decimalValue().signum() >= 0
            && value.decimalValue().compareTo(max) <= 0;
    }

    /** Reports the problem in place of the default message. Returns true when there is no problem. */
    static boolean report(String problem, ConstraintValidatorContext context) {
        if (problem == null) return true;
        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(problem).addConstraintViolation();
        return false;
    }
}
