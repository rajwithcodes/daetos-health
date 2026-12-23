
import { useId } from "react";

import "./Radio.css";

const VALID_SIZES = ["sm", "md", "lg"];

function Radio({
    id,
    size = "md",
    label,
    disabled = false,
    invalid = false,
    className = "",
    ref,
    "aria-invalid": ariaInvalid,
    ...props
}) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    const resolvedSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const resolvedAriaInvalid = invalid
        ? true
        : ariaInvalid;

    const isInvalid =
        resolvedAriaInvalid === true ||
        resolvedAriaInvalid === "true" ||
        resolvedAriaInvalid === "grammar" ||
        resolvedAriaInvalid === "spelling";

    const radioClassName = [
        "dh-radio",
        `dh-radio--${resolvedSize}`,
        disabled && "dh-radio--disabled",
        isInvalid && "dh-radio--invalid",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <label
            htmlFor={inputId}
            className={radioClassName}
        >
            <span className="dh-radio__control">
                <input
                    {...props}
                    id={inputId}
                    ref={ref}
                    type="radio"
                    disabled={disabled}
                    aria-invalid={resolvedAriaInvalid}
                    className="dh-radio__input"
                />

                <span
                    className="dh-radio__indicator"
                    aria-hidden="true"
                >
                    <span className="dh-radio__dot" />
                </span>
            </span>

            {label != null && (
                <span className="dh-radio__label">
                    {label}
                </span>
            )}
        </label>
    );
}

export default Radio;
