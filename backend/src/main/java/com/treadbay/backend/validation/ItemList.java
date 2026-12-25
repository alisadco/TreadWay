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

/** A JSON list of parts, labor and other charges, as made by the items table on screen. */
@Constraint(validatedBy = ItemList.Validator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface ItemList {
    String message() default "is not valid";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ItemList, String> {
        private static final Set<String> KINDS = Set.of("part", "labor", "misc");
        private static final BigDecimal MAX_NUMBER = new BigDecimal("999999.99");
        private static final int MAX_NAME = 200;

        @Override
        public boolean isValid(String json, ConstraintValidatorContext context) {
            return json == null || JsonRules.report(findProblem(JsonRules.parse(json)), context);
        }

        private String findProblem(JsonNode items) {
            if (items == null || !items.isArray()) return "must be a JSON list";
            int number = 1;
            for (JsonNode item : items) {
                String problem = findItemProblem(item);
                if (problem != null) return "Item " + number + " " + problem;
                number++;
            }
            return null;
        }

        private String findItemProblem(JsonNode item) {
            JsonNode kind = item.get("kind");
            JsonNode name = item.get("name");
            JsonNode inventoryId = item.get("inventoryId");
            if (kind == null || !kind.isString() || !KINDS.contains(kind.stringValue())) {
                return "must be a part, labor or misc";
            }
            if (name == null || !name.isString() || name.stringValue().isBlank()) return "needs a name";
            if (name.stringValue().length() > MAX_NAME) return "has a name longer than " + MAX_NAME + " characters";
            if (!JsonRules.isNumberUpTo(item.get("qty"), MAX_NUMBER)) return "needs a quantity from 0 to " + MAX_NUMBER;
            if (!JsonRules.isNumberUpTo(item.get("price"), MAX_NUMBER)) return "needs a price from 0 to " + MAX_NUMBER;
            if (inventoryId != null && !inventoryId.isNull()
                    && !(inventoryId.isIntegralNumber() && inventoryId.canConvertToLong())) {
                return "has an inventory id that is not a whole number";
            }
            return null;
        }
    }
}
