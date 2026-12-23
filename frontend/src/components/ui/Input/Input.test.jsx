
import { createRef, useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import Input from "./Input";

describe("Input — rendering and defaults", () => {
    it("renders a native input", () => {
        render(<Input aria-label="Patient name" />);

        expect(screen.getByRole("textbox").tagName).toBe("INPUT");
    });

    it("uses text type by default", () => {
        render(<Input aria-label="Patient name" />);

        expect(screen.getByRole("textbox")).toHaveAttribute(
            "type",
            "text"
        );
    });

    it("uses medium size by default", () => {
        render(<Input aria-label="Patient name" />);

        expect(screen.getByRole("textbox").parentElement)
            .toHaveClass("dh-input--md");
    });

    it("uses full width by default", () => {
        render(<Input aria-label="Patient name" />);

        expect(screen.getByRole("textbox").parentElement)
            .toHaveClass("dh-input--full-width");
    });

    it("renders a placeholder", () => {
        render(<Input placeholder="Enter patient name" />);

        expect(
            screen.getByPlaceholderText("Enter patient name")
        ).toBeInTheDocument();
    });
});

describe("Input — sizes", () => {
    it.each(["sm", "md", "lg", "xl"])(
        "supports the %s size",
        (size) => {
            render(<Input size={size} aria-label="Patient name" />);

            expect(screen.getByRole("textbox").parentElement)
                .toHaveClass(`dh-input--${size}`);
        }
    );

    it("falls back to medium for an invalid size", () => {
        render(<Input size="invalid" aria-label="Patient name" />);

        expect(screen.getByRole("textbox").parentElement)
            .toHaveClass("dh-input--md");
    });
});

describe("Input — value and interaction", () => {
    it("supports an uncontrolled default value", () => {
        render(<Input defaultValue="Demo Patient" />);

        expect(screen.getByRole("textbox"))
            .toHaveValue("Demo Patient");
    });

    it("accepts user typing", async () => {
        const user = userEvent.setup();

        render(<Input aria-label="Patient name" />);

        await user.type(screen.getByRole("textbox"), "Demo Patient");

        expect(screen.getByRole("textbox"))
            .toHaveValue("Demo Patient");
    });

    it("calls onChange when edited", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(<Input onChange={onChange} />);

        await user.type(screen.getByRole("textbox"), "ABC");

        expect(onChange).toHaveBeenCalledTimes(3);
    });

    it("supports controlled input behavior", async () => {
        const user = userEvent.setup();

        function ControlledInput() {
            const [value, setValue] = useState("");

            return (
                <Input
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                />
            );
        }

        render(<ControlledInput />);

        await user.type(screen.getByRole("textbox"), "Controlled");

        expect(screen.getByRole("textbox"))
            .toHaveValue("Controlled");
    });

    it("updates when the controlled value changes", () => {
        const onChange = vi.fn();

        const { rerender } = render(
            <Input value="First" onChange={onChange} />
        );

        rerender(<Input value="Second" onChange={onChange} />);

        expect(screen.getByRole("textbox")).toHaveValue("Second");
    });

    it("supports clearing the value", async () => {
        const user = userEvent.setup();

        render(<Input defaultValue="Demo Patient" />);

        await user.clear(screen.getByRole("textbox"));

        expect(screen.getByRole("textbox")).toHaveValue("");
    });
});

describe("Input — disabled and read-only", () => {
    it("disables the native input", () => {
        render(<Input disabled />);

        const input = screen.getByRole("textbox");

        expect(input).toBeDisabled();
        expect(input.parentElement).toHaveClass("dh-input--disabled");
    });

    it("prevents typing when disabled", async () => {
        const user = userEvent.setup();

        render(<Input disabled defaultValue="Original" />);

        const input = screen.getByRole("textbox");

        await user.type(input, "Changed");

        expect(input).toHaveValue("Original");
    });

    it("supports the read-only state", () => {
        render(<Input readOnly defaultValue="DH-000001" />);

        const input = screen.getByRole("textbox");

        expect(input).toHaveAttribute("readonly");
        expect(input.parentElement).toHaveClass("dh-input--readonly");
    });

    it("prevents editing a read-only value", async () => {
        const user = userEvent.setup();

        render(<Input readOnly defaultValue="Original" />);

        const input = screen.getByRole("textbox");

        await user.type(input, "Changed");

        expect(input).toHaveValue("Original");
    });
});

describe("Input — validation and accessibility", () => {
    it("supports the invalid property", () => {
        render(<Input invalid />);

        const input = screen.getByRole("textbox");

        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input.parentElement).toHaveClass("dh-input--invalid");
    });

    it.each([true, "true", "grammar", "spelling"])(
        "supports aria-invalid=%s",
        (value) => {
            render(<Input aria-invalid={value} />);

            const input = screen.getByRole("textbox");

            expect(input).toHaveAttribute("aria-invalid", String(value));
            expect(input.parentElement).toHaveClass("dh-input--invalid");
        }
    );

    it("does not apply invalid styling for aria-invalid=false", () => {
        render(<Input aria-invalid={false} />);

        const input = screen.getByRole("textbox");

        expect(input).toHaveAttribute("aria-invalid", "false");
        expect(input.parentElement)
            .not.toHaveClass("dh-input--invalid");
    });

    it("prioritizes invalid=true over aria-invalid=false", () => {
        render(<Input invalid aria-invalid={false} />);

        expect(screen.getByRole("textbox"))
            .toHaveAttribute("aria-invalid", "true");
    });

    it("supports associated labels and error descriptions", () => {
        render(
            <>
                <label htmlFor="patient-name">Patient name</label>

                <Input
                    id="patient-name"
                    invalid
                    aria-describedby="patient-error"
                />

                <p id="patient-error">Patient name is required.</p>
            </>
        );

        const input = screen.getByRole("textbox", {
            name: "Patient name",
        });

        expect(input).toHaveAccessibleDescription(
            "Patient name is required."
        );
    });
});

describe("Input — icons and actions", () => {
    it("renders a decorative left icon", () => {
        render(<Input leftIcon={<svg data-testid="left-icon" />} />);

        expect(screen.getByTestId("left-icon").parentElement)
            .toHaveAttribute("aria-hidden", "true");
    });

    it("renders a decorative right icon", () => {
        render(<Input rightIcon={<svg data-testid="right-icon" />} />);

        expect(screen.getByTestId("right-icon").parentElement)
            .toHaveAttribute("aria-hidden", "true");
    });

    it("supports both decorative icons", () => {
        render(
            <Input
                leftIcon={<svg data-testid="left-icon" />}
                rightIcon={<svg data-testid="right-icon" />}
            />
        );

        expect(screen.getByTestId("left-icon")).toBeInTheDocument();
        expect(screen.getByTestId("right-icon")).toBeInTheDocument();
    });

    it("supports an accessible interactive right action", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <Input
                rightAction={
                    <button type="button" onClick={onClick}>
                        Clear input
                    </button>
                }
            />
        );

        await user.click(
            screen.getByRole("button", { name: "Clear input" })
        );

        expect(onClick).toHaveBeenCalledOnce();
    });
});

describe("Input — forms and keyboard", () => {
    it("supports native required validation", () => {
        render(<Input required />);

        const input = screen.getByRole("textbox");

        expect(input).toBeRequired();
        expect(input).toBeInvalid();
    });

    it("includes its value in native FormData", () => {
        render(
            <form data-testid="form">
                <Input name="patientName" defaultValue="Demo Patient" />
            </form>
        );

        const formData = new FormData(screen.getByTestId("form"));

        expect(formData.get("patientName")).toBe("Demo Patient");
    });

    it("excludes disabled inputs from FormData", () => {
        render(
            <form data-testid="form">
                <Input name="patientName" disabled defaultValue="Demo" />
            </form>
        );

        const formData = new FormData(screen.getByTestId("form"));

        expect(formData.has("patientName")).toBe(false);
    });

    it("receives keyboard focus", async () => {
        const user = userEvent.setup();

        render(<Input />);

        await user.tab();

        expect(screen.getByRole("textbox")).toHaveFocus();
    });

    it("skips disabled inputs during keyboard navigation", async () => {
        const user = userEvent.setup();

        render(
            <>
                <Input disabled aria-label="Disabled" />
                <Input aria-label="Enabled" />
            </>
        );

        await user.tab();

        expect(
            screen.getByRole("textbox", { name: "Enabled" })
        ).toHaveFocus();
    });
});

describe("Input — customization", () => {
    it("supports custom wrapper classes", () => {
        render(<Input className="custom-input" />);

        expect(screen.getByRole("textbox").parentElement)
            .toHaveClass("custom-input");
    });

    it("supports disabling full width", () => {
        render(<Input fullWidth={false} />);

        expect(screen.getByRole("textbox").parentElement)
            .not.toHaveClass("dh-input--full-width");
    });

    it("forwards native attributes", () => {
        render(
            <Input
                type="email"
                name="email"
                autoComplete="email"
                maxLength={100}
            />
        );

        const input = screen.getByRole("textbox");

        expect(input).toHaveAttribute("type", "email");
        expect(input).toHaveAttribute("name", "email");
        expect(input).toHaveAttribute("autocomplete", "email");
        expect(input).toHaveAttribute("maxlength", "100");
    });

    it("forwards the ref to the native input", () => {
        const ref = createRef();

        render(<Input ref={ref} />);

        expect(ref.current).toBe(screen.getByRole("textbox"));
    });
});

describe("Input — React Hook Form integration", () => {
    function TestForm({ onSubmit }) {
        const { register, handleSubmit } = useForm();

        return (
            <form onSubmit={handleSubmit(onSubmit)}>
                <Input
                    aria-label="Patient name"
                    {...register("patientName", { required: true })}
                />

                <button type="submit">Submit</button>
            </form>
        );
    }

    it("registers and submits the input value", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<TestForm onSubmit={onSubmit} />);

        await user.type(screen.getByRole("textbox"), "Demo Patient");
        await user.click(screen.getByRole("button", { name: "Submit" }));

        expect(onSubmit).toHaveBeenCalledOnce();
        expect(onSubmit.mock.calls[0][0]).toEqual({
            patientName: "Demo Patient",
        });
    });

    it("blocks submission when required validation fails", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<TestForm onSubmit={onSubmit} />);

        await user.click(screen.getByRole("button", { name: "Submit" }));

        expect(onSubmit).not.toHaveBeenCalled();
    });
});
