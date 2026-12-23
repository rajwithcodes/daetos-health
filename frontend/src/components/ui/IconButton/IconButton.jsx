import Button from "../Button";

import "./IconButton.css";

function IconButton({
    icon,
    label,
    variant = "ghost",
    size = "md",
    loading = false,
    disabled = false,
    className = "",
    ref,
    ...props
}) {
    const accessibleLabel =
        typeof label === "string" ? label.trim() : "";

    if (!accessibleLabel) {
        throw new Error(
            "IconButton requires a non-empty accessible label."
        );
    }

    const iconButtonClassName = [
        "dh-icon-button",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <Button
            {...props}
            ref={ref}
            variant={variant}
            size={size}
            loading={loading}
            disabled={disabled}
            fullWidth={false}
            leftIcon={icon}
            className={iconButtonClassName}
            aria-label={accessibleLabel}
        />
    );
}

export default IconButton;