
import { createRef, useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import Textarea from "./Textarea";

describe("Textarea — rendering and defaults", () => {
    it("renders a native textarea", () => {
        render(<Textarea />);

        expect(screen.getByRole("textbox").tagName).toBe("TEXTAREA");
    });

    it("uses four rows by default", () => {
        render(<Textarea />);

        expect(screen.getByRole("textbox"))
            .toHaveAttribute("rows", "4");
    });

    it("uses medium size by default", () => {
        render(<Textarea />);

        expect(screen.getByRole("textbox"))
            .toHaveClass("dh-textarea--md");
    });

    it("uses full width by default", () => {
        render(<Textarea />);

        expect(screen.getByRole("textbox"))
            .toHaveClass("dh-textarea--full-width");
    });

    it("renders a placeholder", () => {
        render(<Textarea placeholder="Enter clinical notes" />);

        expect(screen.getByPlaceholderText("Enter clinical notes"))
            .toBeInTheDocument();
    });
});

describe("Textarea — sizes", () => {
    it.each(["sm", "md", "lg", "xl"])(
        "supports the %s size",
        (size) => {
            render(<Textarea size={size} />);

            expect(screen.getByRole("textbox"))
                .toHaveClass(`dh-textarea--${size}`);
        }
    );

    it("falls back to medium for an invalid size", () => {
        render(<Textarea size="invalid" />);

        expect(screen.getByRole("textbox"))
            .toHaveClass("dh-textarea--md");
    });
});

describe("Textarea — value management", () => {
    it("supports uncontrolled default values", () => {
        render(<Textarea defaultValue="Demo notes" />);

        expect(screen.getByRole("textbox")).toHaveValue("Demo notes");
    });

    it("supports multiline typing", async () => {
        const user = userEvent.setup();

        render(<Textarea />);

        await user.type(
            screen.getByRole("textbox"),
            "First line{Enter}Second line"
        );

        expect(screen.getByRole("textbox"))
            .toHaveValue("First line\nSecond line");
    });

    it("calls onChange when edited", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(<Textarea onChange={onChange} />);

        await user.type(screen.getByRole("textbox"), "ABC");

        expect(onChange).toHaveBeenCalledTimes(3);
    });

    it("supports controlled values", async () => {
        const user = userEvent.setup();

        function ControlledTextarea() {
            const [value, setValue] = useState("");

            return (
                <Textarea
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                />
            );
        }

        render(<ControlledTextarea />);

        await user.type(screen.getByRole("textbox"), "Demo notes");

        expect(screen.getByRole("textbox")).toHaveValue("Demo notes");
    });

    it("updates when a controlled value changes", () => {
        const onChange = vi.fn();

        const { rerender } = render(
            <Textarea value="First" onChange={onChange} />
        );

        rerender(<Textarea value="Second" onChange={onChange} />);

        expect(screen.getByRole("textbox")).toHaveValue("Second");
    });

    it("supports clearing the value", async () => {
        const user = userEvent.setup();

        render(<Textarea defaultValue="Demo notes" />);

        await user.clear(screen.getByRole("textbox"));

        expect(screen.getByRole("textbox")).toHaveValue("");
    });

    it("respects the maximum length during typing", async () => {
        const user = userEvent.setup();

        render(<Textarea maxLength={5} />);

        await user.type(screen.getByRole("textbox"), "123456789");

        expect(screen.getByRole("textbox")).toHaveValue("12345");
    });
});

describe("Textarea — disabled and read-only", () => {
    it("supports the disabled state", () => {
        render(<Textarea disabled />);

        const textarea = screen.getByRole("textbox");

        expect(textarea).toBeDisabled();
        expect(textarea).toHaveClass("dh-textarea--disabled");
    });

    it("prevents typing when disabled", async () => {
        const user = userEvent.setup();

        render(<Textarea disabled defaultValue="Original" />);

        await user.type(screen.getByRole("textbox"), "Changed");

        expect(screen.getByRole("textbox")).toHaveValue("Original");
    });

    it("supports the read-only state", () => {
        render(<Textarea readOnly />);

        const textarea = screen.getByRole("textbox");

        expect(textarea).toHaveAttribute("readonly");
        expect(textarea).toHaveClass("dh-textarea--readonly");
    });

    it("prevents editing read-only content", async () => {
        const user = userEvent.setup();

        render(<Textarea readOnly defaultValue="Original" />);

        await user.type(screen.getByRole("textbox"), "Changed");

        expect(screen.getByRole("textbox")).toHaveValue("Original");
    });
});

describe("Textarea — validation and accessibility", () => {
    it("supports the invalid property", () => {
        render(<Textarea invalid />);

        const textarea = screen.getByRole("textbox");

        expect(textarea).toHaveAttribute("aria-invalid", "true");
        expect(textarea).toHaveClass("dh-textarea--invalid");
    });

    it.each([true, "true", "grammar", "spelling"])(
        "supports aria-invalid=%s",
        (value) => {
            render(<Textarea aria-invalid={value} />);

            const textarea = screen.getByRole("textbox");

            expect(textarea).toHaveAttribute("aria-invalid", String(value));
            expect(textarea).toHaveClass("dh-textarea--invalid");
        }
    );

    it("does not apply invalid styling for aria-invalid=false", () => {
        render(<Textarea aria-invalid={false} />);

        const textarea = screen.getByRole("textbox");

        expect(textarea).toHaveAttribute("aria-invalid", "false");
        expect(textarea).not.toHaveClass("dh-textarea--invalid");
    });

    it("prioritizes invalid=true over aria-invalid=false", () => {
        render(<Textarea invalid aria-invalid={false} />);

        expect(screen.getByRole("textbox"))
            .toHaveAttribute("aria-invalid", "true");
    });

    it("supports associated labels and descriptions", () => {
        render(
            <>
                <label htmlFor="clinical-notes">Clinical notes</label>

                <Textarea
                    id="clinical-notes"
                    invalid
                    aria-describedby="notes-error"
                />

                <p id="notes-error">Clinical notes are required.</p>
            </>
        );

        expect(
            screen.getByRole("textbox", { name: "Clinical notes" })
        ).toHaveAccessibleDescription("Clinical notes are required.");
    });
});

describe("Textarea — resizing", () => {
    it("uses vertical resize by default", () => {
        render(<Textarea />);

        expect(screen.getByRole("textbox"))
            .toHaveClass("dh-textarea--resize-vertical");
    });

    it("supports disabling resize", () => {
        render(<Textarea resize="none" />);

        expect(screen.getByRole("textbox"))
            .toHaveClass("dh-textarea--resize-none");
    });

    it("falls back to vertical resize for invalid options", () => {
        render(<Textarea resize="invalid" />);

        expect(screen.getByRole("textbox"))
            .toHaveClass("dh-textarea--resize-vertical");
    });
});

describe("Textarea — forms and keyboard", () => {
    it("supports native required validation", () => {
        render(<Textarea required />);

        expect(screen.getByRole("textbox")).toBeRequired();
        expect(screen.getByRole("textbox")).toBeInvalid();
    });

    it("includes multiline values in native FormData", () => {
        render(
            <form data-testid="form">
                <Textarea
                    name="notes"
                    defaultValue={"First line\nSecond line"}
                />
            </form>
        );

        const formData = new FormData(screen.getByTestId("form"));

        expect(formData.get("notes")).toBe("First line\nSecond line");
    });

    it("excludes disabled textareas from FormData", () => {
        render(
            <form data-testid="form">
                <Textarea name="notes" disabled defaultValue="Demo" />
            </form>
        );

        expect(new FormData(screen.getByTestId("form")).has("notes"))
            .toBe(false);
    });

    it("receives keyboard focus", async () => {
        const user = userEvent.setup();

        render(<Textarea />);

        await user.tab();

        expect(screen.getByRole("textbox")).toHaveFocus();
    });

    it("skips disabled textareas during keyboard navigation", async () => {
        const user = userEvent.setup();

        render(
            <>
                <Textarea disabled aria-label="Disabled" />
                <Textarea aria-label="Enabled" />
            </>
        );

        await user.tab();

        expect(
            screen.getByRole("textbox", { name: "Enabled" })
        ).toHaveFocus();
    });
});

describe("Textarea — customization", () => {
    it("supports custom classes", () => {
        render(<Textarea className="custom-textarea" />);

        expect(screen.getByRole("textbox"))
            .toHaveClass("dh-textarea", "custom-textarea");
    });

    it("supports disabling full width", () => {
        render(<Textarea fullWidth={false} />);

        expect(screen.getByRole("textbox"))
            .not.toHaveClass("dh-textarea--full-width");
    });

    it("supports custom row counts", () => {
        render(<Textarea rows={8} />);

        expect(screen.getByRole("textbox")).toHaveAttribute("rows", "8");
    });

    it("forwards native attributes", () => {
        render(
            <Textarea
                name="notes"
                maxLength={500}
                minLength={5}
            />
        );

        const textarea = screen.getByRole("textbox");

        expect(textarea).toHaveAttribute("name", "notes");
        expect(textarea).toHaveAttribute("maxlength", "500");
        expect(textarea).toHaveAttribute("minlength", "5");
    });

    it("forwards the ref to the native textarea", () => {
        const ref = createRef();

        render(<Textarea ref={ref} />);

        expect(ref.current).toBe(screen.getByRole("textbox"));
    });
});

describe("Textarea — React Hook Form integration", () => {
    function TestForm({ onSubmit }) {
        const { register, handleSubmit } = useForm();

        return (
            <form onSubmit={handleSubmit(onSubmit)}>
                <Textarea
                    aria-label="Clinical notes"
                    {...register("notes", { required: true })}
                />

                <button type="submit">Submit</button>
            </form>
        );
    }

    it("registers and submits multiline content", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<TestForm onSubmit={onSubmit} />);

        await user.type(
            screen.getByRole("textbox"),
            "First line{Enter}Second line"
        );

        await user.click(screen.getByRole("button", { name: "Submit" }));

        expect(onSubmit).toHaveBeenCalledOnce();

        expect(onSubmit.mock.calls[0][0]).toEqual({
            notes: "First line\nSecond line",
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
