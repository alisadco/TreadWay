package com.treadbay.backend.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.Pattern;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** A US or Canadian phone number, in any common style. Empty is allowed. */
@Pattern(regexp = "|[()+ .-]*(1[()+ .-]*)?[2-9]([()+ .-]*[0-9]){9}[()+ .-]*")
@ReportAsSingleViolation
@Constraint(validatedBy = {})
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Phone {
    String message() default "must be a 10-digit US or Canadian number";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
