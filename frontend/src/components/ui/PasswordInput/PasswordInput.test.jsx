
import { createRef, useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import PasswordInput from "./PasswordInput";

const DEMO_PASSWORD = "FictionalDemo123";

function getPasswordInput() {
    return screen.getByLabelText("Password", {
        selector: "input",
    });
}

describe("PasswordInput — rendering and defaults", () => {
    it("renders a native input", () => {
        render(<PasswordInput aria-label="Password" />);

        expect(getPasswordInput().tagName).toBe("INPUT");
    });

    it("masks the password by default", () => {
        render(<PasswordInput aria-label="Password" />);

        expect(getPasswordInput()).toHaveAttribute("type", "password");
    });

    it("uses current-password autocomplete by default", () => {
        render(<PasswordInput aria-label="Password" />);

        expect(getPasswordInput())
            .toHaveAttribute("autocomplete", "current-password");
    });

    it("renders an accessible visibility button", () => {
        render(<PasswordInput aria-label="Password" />);

        expect(
            screen.getByRole("button", { name: "Show password" })
        ).toBeEnabled();
    });

    it("disables automatic capitalization and spelling correction", () => {
        render(<PasswordInput aria-label="Password" />);

        const input = getPasswordInput();

        expect(input).toHaveAttribute("autocapitalize", "none");
        expect(input).toHaveAttribute("autocorrect", "off");
        expect(input).toHaveAttribute("spellcheck", "false");
    });
});

describe("PasswordInput — sizes", () => {
    it.each(["sm", "md", "lg", "xl"])(
        "supports the %s size",
        (size) => {
            render(<PasswordInput aria-label="Password" size={size} />);

            expect(getPasswordInput().parentElement)
                .toHaveClass(`dh-input--${size}`);
        }
    );

    it("falls back to medium for an invalid size", () => {
        render(<PasswordInput aria-label="Password" size="invalid" />);

        expect(getPasswordInput().parentElement)
            .toHaveClass("dh-input--md");
    });
});

describe("PasswordInput — visibility", () => {
    it("reveals the password when requested", async () => {
        const user = userEvent.setup();

        render(<PasswordInput aria-label="Password" />);

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        expect(getPasswordInput()).toHaveAttribute("type", "text");
    });

    it("hides a revealed password", async () => {
        const user = userEvent.setup();

        render(<PasswordInput aria-label="Password" />);

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        await user.click(
            screen.getByRole("button", { name: "Hide password" })
        );

        expect(getPasswordInput()).toHaveAttribute("type", "password");
    });

    it("updates the accessible toggle name", async () => {
        const user = userEvent.setup();

        render(<PasswordInput aria-label="Password" />);

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        expect(
            screen.getByRole("button", { name: "Hide password" })
        ).toBeInTheDocument();
    });

    it("preserves the password through visibility changes", async () => {
        const user = userEvent.setup();

        render(
            <PasswordInput
                aria-label="Password"
                defaultValue={DEMO_PASSWORD}
            />
        );

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        expect(getPasswordInput()).toHaveValue(DEMO_PASSWORD);

        await user.click(
            screen.getByRole("button", { name: "Hide password" })
        );

        expect(getPasswordInput()).toHaveValue(DEMO_PASSWORD);
    });

    it("does not fire onChange when visibility changes", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <PasswordInput
                aria-label="Password"
                onChange={onChange}
            />
        );

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        expect(onChange).not.toHaveBeenCalled();
    });

    it("keeps the same native input during visibility changes", async () => {
        const user = userEvent.setup();

        render(<PasswordInput aria-label="Password" />);

        const originalInput = getPasswordInput();

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        expect(getPasswordInput()).toBe(originalInput);
    });
});

describe("PasswordInput — value management", () => {
    it("supports default values", () => {
        render(
            <PasswordInput
                aria-label="Password"
                defaultValue={DEMO_PASSWORD}
            />
        );

        expect(getPasswordInput()).toHaveValue(DEMO_PASSWORD);
    });

    it("accepts user typing", async () => {
        const user = userEvent.setup();

        render(<PasswordInput aria-label="Password" />);

        await user.type(getPasswordInput(), DEMO_PASSWORD);

        expect(getPasswordInput()).toHaveValue(DEMO_PASSWORD);
    });

    it("supports controlled values", async () => {
        const user = userEvent.setup();

        function ControlledPassword() {
            const [value, setValue] = useState("");

            return (
                <PasswordInput
                    aria-label="Password"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                />
            );
        }

        render(<ControlledPassword />);

        await user.type(getPasswordInput(), DEMO_PASSWORD);

        expect(getPasswordInput()).toHaveValue(DEMO_PASSWORD);
    });

    it("supports clearing the password", async () => {
        const user = userEvent.setup();

        render(
            <PasswordInput
                aria-label="Password"
                defaultValue={DEMO_PASSWORD}
            />
        );

        await user.clear(getPasswordInput());

        expect(getPasswordInput()).toHaveValue("");
    });
});

describe("PasswordInput — disabled and read-only", () => {
    it("disables the input and visibility button", () => {
        render(<PasswordInput aria-label="Password" disabled />);

        expect(getPasswordInput()).toBeDisabled();

        expect(
            screen.getByRole("button", { name: "Show password" })
        ).toBeDisabled();
    });

    it("prevents revealing a disabled password", async () => {
        const user = userEvent.setup();

        render(<PasswordInput aria-label="Password" disabled />);

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        expect(getPasswordInput()).toHaveAttribute("type", "password");
    });

    it("masks a revealed password when disabled", async () => {
        const user = userEvent.setup();

        const { rerender } = render(
            <PasswordInput aria-label="Password" />
        );

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        rerender(<PasswordInput aria-label="Password" disabled />);

        expect(getPasswordInput()).toHaveAttribute("type", "password");
    });

    it("prevents editing a read-only password", async () => {
        const user = userEvent.setup();

        render(
            <PasswordInput
                aria-label="Password"
                readOnly
                defaultValue={DEMO_PASSWORD}
            />
        );

        await user.type(getPasswordInput(), "Changed");

        expect(getPasswordInput()).toHaveAttribute("readonly");
        expect(getPasswordInput()).toHaveValue(DEMO_PASSWORD);
    });

    it("allows visibility changes for read-only passwords", async () => {
        const user = userEvent.setup();

        render(<PasswordInput aria-label="Password" readOnly />);

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        expect(getPasswordInput()).toHaveAttribute("type", "text");
    });
});

describe("PasswordInput — accessibility", () => {
    it("supports invalid styling and ARIA", () => {
        render(<PasswordInput aria-label="Password" invalid />);

        expect(getPasswordInput()).toHaveAttribute("aria-invalid", "true");

        expect(getPasswordInput().parentElement)
            .toHaveClass("dh-input--invalid");
    });

    it("links the toggle to an explicitly provided input ID", () => {
        render(
            <PasswordInput
                id="login-password"
                aria-label="Password"
            />
        );

        expect(
            screen.getByRole("button", { name: "Show password" })
        ).toHaveAttribute("aria-controls", "login-password");
    });

    it("generates an ID when none is provided", () => {
        render(<PasswordInput aria-label="Password" />);

        const id = getPasswordInput().id;

        expect(id).not.toBe("");

        expect(
            screen.getByRole("button", { name: "Show password" })
        ).toHaveAttribute("aria-controls", id);
    });

    it("generates distinct IDs for multiple password fields", () => {
        render(
            <>
                <PasswordInput aria-label="First password" />
                <PasswordInput aria-label="Second password" />
            </>
        );

        expect(screen.getByLabelText("First password").id)
            .not.toBe(screen.getByLabelText("Second password").id);
    });
});

describe("PasswordInput — forms and keyboard", () => {
    it("does not submit a form when visibility is toggled", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());

        render(
            <form onSubmit={onSubmit}>
                <PasswordInput aria-label="Password" />
            </form>
        );

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("includes the password in native FormData", () => {
        render(
            <form data-testid="form">
                <PasswordInput
                    name="password"
                    defaultValue={DEMO_PASSWORD}
                />
            </form>
        );

        expect(new FormData(screen.getByTestId("form")).get("password"))
            .toBe(DEMO_PASSWORD);
    });

    it("supports native required validation", () => {
        render(<PasswordInput aria-label="Password" required />);

        expect(getPasswordInput()).toBeRequired();
        expect(getPasswordInput()).toBeInvalid();
    });

    it("supports keyboard navigation from input to toggle", async () => {
        const user = userEvent.setup();

        render(<PasswordInput aria-label="Password" />);

        await user.tab();

        expect(getPasswordInput()).toHaveFocus();

        await user.tab();

        expect(
            screen.getByRole("button", { name: "Show password" })
        ).toHaveFocus();
    });

    it.each(["{Enter}", " "])(
        "supports visibility activation with keyboard input %s",
        async (key) => {
            const user = userEvent.setup();

            render(<PasswordInput aria-label="Password" />);

            await user.tab();
            await user.tab();
            await user.keyboard(key);

            expect(getPasswordInput()).toHaveAttribute("type", "text");
        }
    );
});

describe("PasswordInput — customization", () => {
    it("supports custom autocomplete values", () => {
        render(
            <PasswordInput
                aria-label="Password"
                autoComplete="new-password"
            />
        );

        expect(getPasswordInput())
            .toHaveAttribute("autocomplete", "new-password");
    });

    it("supports custom wrapper classes", () => {
        render(
            <PasswordInput
                aria-label="Password"
                className="custom-password"
            />
        );

        expect(getPasswordInput().parentElement)
            .toHaveClass("dh-password-input", "custom-password");
    });

    it("forwards native input attributes", () => {
        render(
            <PasswordInput
                aria-label="Password"
                name="password"
                minLength={8}
                maxLength={72}
            />
        );

        const input = getPasswordInput();

        expect(input).toHaveAttribute("name", "password");
        expect(input).toHaveAttribute("minlength", "8");
        expect(input).toHaveAttribute("maxlength", "72");
    });

    it("forwards the ref to the native input", () => {
        const ref = createRef();

        render(<PasswordInput aria-label="Password" ref={ref} />);

        expect(ref.current).toBe(getPasswordInput());
    });
});

describe("PasswordInput — React Hook Form integration", () => {
    function TestForm({ onSubmit }) {
        const { register, handleSubmit } = useForm();

        return (
            <form onSubmit={handleSubmit(onSubmit)}>
                <PasswordInput
                    aria-label="Password"
                    {...register("password", { required: true })}
                />

                <button type="submit">Submit</button>
            </form>
        );
    }

    it("submits the registered password after visibility changes", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<TestForm onSubmit={onSubmit} />);

        await user.type(getPasswordInput(), DEMO_PASSWORD);

        await user.click(
            screen.getByRole("button", { name: "Show password" })
        );

        await user.click(screen.getByRole("button", { name: "Submit" }));

        expect(onSubmit).toHaveBeenCalledOnce();

        expect(onSubmit.mock.calls[0][0]).toEqual({
            password: DEMO_PASSWORD,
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

describe("PasswordInput — visibility security regression", () => {
    it("keeps the password masked after disabling and re-enabling", async () => {
        const user = userEvent.setup();

        const { rerender } = render(
            <PasswordInput
                aria-label="Password"
                defaultValue={DEMO_PASSWORD}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Show password",
            })
        );

        expect(getPasswordInput()).toHaveAttribute("type", "text");

        rerender(
            <PasswordInput
                aria-label="Password"
                defaultValue={DEMO_PASSWORD}
                disabled
            />
        );

        expect(getPasswordInput()).toHaveAttribute("type", "password");

        rerender(
            <PasswordInput
                aria-label="Password"
                defaultValue={DEMO_PASSWORD}
            />
        );

        expect(getPasswordInput()).toHaveAttribute("type", "password");

        expect(getPasswordInput()).toHaveValue(DEMO_PASSWORD);

        expect(
            screen.getByRole("button", {
                name: "Show password",
            })
        ).toBeEnabled();
    });
});
