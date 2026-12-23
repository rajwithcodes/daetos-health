
import { useId } from "react";

import "./Switch.css";

const VALID_SIZES = ["sm", "md", "lg"];

function Switch({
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

    const switchClassName = [
        "dh-switch",
        `dh-switch--${resolvedSize}`,
        disabled && "dh-switch--disabled",
        isInvalid && "dh-switch--invalid",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <label
            htmlFor={inputId}
            className={switchClassName}
        >
            <span className="dh-switch__control">
                <input
                    {...props}
                    id={inputId}
                    ref={ref}
                    type="checkbox"
                    role="switch"
                    disabled={disabled}
                    aria-invalid={resolvedAriaInvalid}
                    className="dh-switch__input"
                />

                <span
                    className="dh-switch__track"
                    aria-hidden="true"
                >
                    <span className="dh-switch__thumb" />
                </span>
            </span>

            {label != null && (
                <span className="dh-switch__label">
                    {label}
                </span>
            )}
        </label>
    );
}

export default Switch;
