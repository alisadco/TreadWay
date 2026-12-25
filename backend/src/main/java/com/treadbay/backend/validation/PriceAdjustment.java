package com.treadbay.backend.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.math.BigDecimal;
import java.util.Set;
import tools.jackson.databind.JsonNode;

/** A JSON object holding a service's discount or surcharge. An empty object means neither. */
@Constraint(validatedBy = PriceAdjustment.Validator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface PriceAdjustment {
    String message() default "is not valid";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<PriceAdjustment, String> {
        private static final Set<String> KINDS = Set.of("discount", "surcharge");
        private static final BigDecimal MAX_VALUE = new BigDecimal("999999.99");
        private static final BigDecimal WHOLE_PRICE = new BigDecimal("100");

        @Override
        public boolean isValid(String json, ConstraintValidatorContext context) {
            return json == null || JsonRules.report(findProblem(JsonRules.parse(json)), context);
        }

        private String findProblem(JsonNode extra) {
            if (extra == null || !extra.isObject()) return "must be a JSON object";
            JsonNode kind = extra.get("kind");
            JsonNode value = extra.get("value");
            if (kind != null && (!kind.isString() || !KINDS.contains(kind.stringValue()))) {
                return "must be a discount or a surcharge";
            }
            if (value == null) return null;
            if (!JsonRules.isNumberUpTo(value, MAX_VALUE)) {
                return "Discount or surcharge must be from 0 to " + MAX_VALUE;
            }
            boolean percent = extra.path("percent").asBoolean(false);
            boolean surcharge = kind != null && kind.stringValue().equals("surcharge");
            if (percent && !surcharge && value.decimalValue().compareTo(WHOLE_PRICE) > 0) {
                return "A discount can’t be more than 100%";
            }
            return null;
        }
    }
}
