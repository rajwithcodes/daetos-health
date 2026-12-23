import {
    useId,
    useRef,
    useLayoutEffect,
    useImperativeHandle,
} from "react";

import { Check, Minus } from "lucide-react";

import "./Checkbox.css";

const VALID_SIZES = ["sm", "md", "lg"];

function Checkbox({
    id,
    size = "md",
    label,
    indeterminate = false,
    disabled = false,
    invalid = false,
    className = "",
    ref,
    onChange,
    "aria-invalid": ariaInvalid,
    ...props
}) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    const inputRef = useRef(null);

    useImperativeHandle(
        ref,
        () => inputRef.current,
        []
    );

    useLayoutEffect(() => {
        if (inputRef.current) {
            inputRef.current.indeterminate =
                indeterminate;
        }
    });

    function handleChange(event) {
        event.currentTarget.indeterminate =
            indeterminate;

        onChange?.(event);
    }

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

    const checkboxClassName = [
        "dh-checkbox",
        `dh-checkbox--${resolvedSize}`,
        disabled && "dh-checkbox--disabled",
        isInvalid && "dh-checkbox--invalid",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <label
            htmlFor={inputId}
            className={checkboxClassName}
        >
            <span className="dh-checkbox__control">
                <input
                    {...props}
                    id={inputId}
                    ref={inputRef}
                    type="checkbox"
                    disabled={disabled}
                    aria-invalid={resolvedAriaInvalid}
                    onChange={handleChange}
                    className="dh-checkbox__input"
                />

                <span
                    className="dh-checkbox__indicator"
                    aria-hidden="true"
                >
                    <Check
                        className="dh-checkbox__check-icon"
                    />

                    <Minus
                        className="dh-checkbox__minus-icon"
                    />
                </span>
            </span>

            {label != null && (
                <span className="dh-checkbox__label">
                    {label}
                </span>
            )}
        </label>
    );
}

export default Checkbox;