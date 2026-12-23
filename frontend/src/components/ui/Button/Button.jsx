import { LoaderCircle } from "lucide-react";

import "./Button.css";

const VALID_VARIANTS = [
    "primary",
    "secondary",
    "soft",
    "ghost",
    "danger",
];

const VALID_SIZES = ["sm", "md", "lg", "xl"];

function Button({
    children,
    variant = "primary",
    size = "md",
    type = "button",
    loading = false,
    loadingText,
    disabled = false,
    fullWidth = false,
    leftIcon,
    rightIcon,
    className = "",
    ref,
    ...props
}) {
    const resolvedVariant = VALID_VARIANTS.includes(variant)
        ? variant
        : "primary";

    const resolvedSize = VALID_SIZES.includes(size)
        ? size
        : "md";

    const isDisabled = disabled || loading;

    const buttonClassName = [
        "dh-button",
        `dh-button--${resolvedVariant}`,
        `dh-button--${resolvedSize}`,
        fullWidth && "dh-button--full-width",
        loading && "dh-button--loading",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <button
            {...props}
            ref={ref}
            type={type}
            className={buttonClassName}
            disabled={isDisabled}
            aria-busy={loading || undefined}
        >
            {loading ? (
                <span
                    className="dh-button__icon dh-button__spinner"
                    aria-hidden="true"
                >
                    <LoaderCircle />
                </span>
            ) : (
                leftIcon && (
                    <span
                        className="dh-button__icon"
                        aria-hidden="true"
                    >
                        {leftIcon}
                    </span>
                )
            )}

            <span className="dh-button__label">
                {loading && loadingText ? loadingText : children}
            </span>

            {!loading && rightIcon && (
                <span
                    className="dh-button__icon"
                    aria-hidden="true"
                >
                    {rightIcon}
                </span>
            )}
        </button>
    );
}

export default Button;