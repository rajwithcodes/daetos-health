
import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import Input from "../Input";

import "./PasswordInput.css";

function PasswordInput({
    id,
    disabled = false,
    autoComplete = "current-password",
    className = "",
    ref,
    ...props
}) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    const [visible, setVisible] = useState(false);

    // Reset password visibility when the component is disabled.
    if (disabled && visible) {
        setVisible(false);
    }

    const isVisible = visible && !disabled;

    const inputClassName = [
        "dh-password-input",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <Input
            {...props}
            id={inputId}
            ref={ref}
            type={isVisible ? "text" : "password"}
            disabled={disabled}
            autoComplete={autoComplete}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={inputClassName}
            rightAction={
                <button
                    type="button"
                    className="dh-password-input__toggle"
                    disabled={disabled}
                    aria-label={
                        isVisible
                            ? "Hide password"
                            : "Show password"
                    }
                    aria-controls={inputId}
                    onClick={() => {
                        setVisible((previous) => !previous);
                    }}
                >
                    {isVisible ? (
                        <EyeOff aria-hidden="true" />
                    ) : (
                        <Eye aria-hidden="true" />
                    )}
                </button>
            }
        />
    );
}

export default PasswordInput;
