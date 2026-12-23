
import "./Input.css";

const VALID_SIZES = ["sm", "md", "lg", "xl"];

function Input({
    type = "text",
    size = "md",
    disabled = false,
    readOnly = false,
    invalid = false,
    fullWidth = true,
    leftIcon,
    rightIcon,
    rightAction,
    className = "",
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

    const inputClassName = [
        "dh-input",
        `dh-input--${resolvedSize}`,
        fullWidth && "dh-input--full-width",
        disabled && "dh-input--disabled",
        readOnly && "dh-input--readonly",
        isInvalid && "dh-input--invalid",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={inputClassName}>
            {leftIcon && (
                <span
                    className="dh-input__icon"
                    aria-hidden="true"
                >
                    {leftIcon}
                </span>
            )}

            <input
                {...props}
                ref={ref}
                type={type}
                className="dh-input__control"
                disabled={disabled}
                readOnly={readOnly}
                aria-invalid={resolvedAriaInvalid}
            />

            {rightIcon && (
                <span
                    className="dh-input__icon"
                    aria-hidden="true"
                >
                    {rightIcon}
                </span>
            )}
            {rightAction && (
                <span className="dh-input__action">
                    {rightAction}
                </span>
            )}
        </div>
    );
}

export default Input;
