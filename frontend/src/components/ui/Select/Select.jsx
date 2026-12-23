
import { ChevronDown } from "lucide-react";

import "./Select.css";

const VALID_SIZES = ["sm", "md", "lg", "xl"];

function Select({
    size = "md",
    options = [],
    placeholder,
    disabled = false,
    invalid = false,
    fullWidth = true,
    className = "",
    value,
    defaultValue,
    children,
    ref,
    "aria-invalid": ariaInvalid,
    ...props
}) {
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

    const resolvedDefaultValue =
        value !== undefined
            ? undefined
            : defaultValue ??
            (placeholder != null ? "" : undefined);

    const selectClassName = [
        "dh-select",
        `dh-select--${resolvedSize}`,
        fullWidth && "dh-select--full-width",
        disabled && "dh-select--disabled",
        isInvalid && "dh-select--invalid",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={selectClassName}>
            <select
                {...props}
                ref={ref}
                value={value}
                defaultValue={resolvedDefaultValue}
                disabled={disabled}
                aria-invalid={resolvedAriaInvalid}
                className="dh-select__control"
            >
                {placeholder != null && (
                    <option value="" disabled>
                        {placeholder}
                    </option>
                )}

                {options.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                        disabled={option.disabled}
                    >
                        {option.label}
                    </option>
                ))}

                {children}
            </select>

            <span
                className="dh-select__icon"
                aria-hidden="true"
            >
                <ChevronDown />
            </span>
        </div>
    );
}

export default Select;
