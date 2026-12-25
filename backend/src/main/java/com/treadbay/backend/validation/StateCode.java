package com.treadbay.backend.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.Pattern;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** A two-letter state or province. Empty is allowed. */
@Pattern(regexp = "|[A-Za-z]{2}")
@ReportAsSingleViolation
@Constraint(validatedBy = {})
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface StateCode {
    String message() default "must be 2 letters, such as MI";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
