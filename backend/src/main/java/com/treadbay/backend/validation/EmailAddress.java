package com.treadbay.backend.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.Pattern;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** An address such as name@example.com. Empty is allowed. */
@Pattern(regexp = "|[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)+")
@ReportAsSingleViolation
@Constraint(validatedBy = {})
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface EmailAddress {
    String message() default "must look like name@example.com";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
