import "./Textarea.css";

const VALID_SIZES = ["sm", "md", "lg", "xl"];

const VALID_RESIZE_OPTIONS = ["none", "vertical"];

function Textarea({
    size = "md",
    rows = 4,
    resize = "vertical",
    disabled = false,
    readOnly = false,
    invalid = false,
    fullWidth = true,
    className = "",
    ref,
    "aria-invalid": ariaInvalid,
    ...props
}) {
    const resolvedSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const resolvedResize = VALID_RESIZE_OPTIONS.includes(resize)
        ? resize
        : "vertical";

    const resolvedAriaInvalid = invalid
        ? true
        : ariaInvalid;

    const isInvalid =
        resolvedAriaInvalid === true ||
        resolvedAriaInvalid === "true" ||
        resolvedAriaInvalid === "grammar" ||
        resolvedAriaInvalid === "spelling";

    const textareaClassName = [
        "dh-textarea",
        `dh-textarea--${resolvedSize}`,
        `dh-textarea--resize-${resolvedResize}`,
        fullWidth && "dh-textarea--full-width",
        disabled && "dh-textarea--disabled",
        readOnly && "dh-textarea--readonly",
        isInvalid && "dh-textarea--invalid",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <textarea
            {...props}
            ref={ref}
            rows={rows}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={resolvedAriaInvalid}
            className={textareaClassName}
        />
    );
}

export default Textarea;