
import { createRef, useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import Checkbox from "./Checkbox";

function renderCheckbox(props = {}) {
    return render(
        <Checkbox label="Patient consent" {...props} />
    );
}

function ControlledCheckbox() {
    const [checked, setChecked] = useState(false);

    return (
        <Checkbox
            label="Patient consent"
            checked={checked}
            onChange={(event) => {
                setChecked(event.target.checked);
            }}
        />
    );
}

function HookFormCheckbox({ onSubmit }) {
    const { register, handleSubmit } = useForm({
        defaultValues: {
            consent: false,
        },
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Checkbox
                label="Patient consent"
                {...register("consent")}
            />

            <button type="submit">Submit</button>
        </form>
    );
}

describe("Checkbox", () => {
    it("renders a native checkbox", () => {
        renderCheckbox();

        expect(
            screen.getByRole("checkbox", {
                name: "Patient consent",
            })
        ).toBeInTheDocument();
    });

    it("is unchecked by default", () => {
        renderCheckbox();

        expect(screen.getByRole("checkbox")).not.toBeChecked();
    });

    it("supports defaultChecked", () => {
        renderCheckbox({ defaultChecked: true });

        expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("supports controlled checked state", () => {
        renderCheckbox({
            checked: true,
            onChange: vi.fn(),
        });

        expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("updates controlled state", async () => {
        const user = userEvent.setup();

        render(<ControlledCheckbox />);

        const checkbox = screen.getByRole("checkbox");

        await user.click(checkbox);
        expect(checkbox).toBeChecked();

        await user.click(checkbox);
        expect(checkbox).not.toBeChecked();
    });

    it("updates uncontrolled state", async () => {
        const user = userEvent.setup();

        renderCheckbox();

        await user.click(screen.getByRole("checkbox"));

        expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("invokes onChange exactly once", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        renderCheckbox({ onChange });

        await user.click(screen.getByRole("checkbox"));

        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("supports label interaction", async () => {
        const user = userEvent.setup();

        renderCheckbox();

        await user.click(screen.getByText("Patient consent"));

        expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("generates a native input ID", () => {
        renderCheckbox();

        expect(screen.getByRole("checkbox").id).not.toBe("");
    });

    it("generates unique IDs for multiple instances", () => {
        render(
            <>
                <Checkbox label="First" />
                <Checkbox label="Second" />
            </>
        );

        const [first, second] = screen.getAllByRole("checkbox");

        expect(first.id).not.toBe(second.id);
    });

    it("supports explicit IDs", () => {
        renderCheckbox({ id: "consent" });

        expect(screen.getByRole("checkbox")).toHaveAttribute(
            "id",
            "consent"
        );
    });

    it("supports an accessible name without visible label", () => {
        render(
            <Checkbox aria-label="Confirm consent" />
        );

        expect(
            screen.getByRole("checkbox", {
                name: "Confirm consent",
            })
        ).toBeInTheDocument();
    });

    it("supports disabled state", () => {
        renderCheckbox({ disabled: true });

        expect(screen.getByRole("checkbox")).toBeDisabled();
    });

    it("inherits disabled fieldset state", () => {
        render(
            <fieldset disabled>
                <Checkbox label="Patient consent" />
            </fieldset>
        );

        expect(screen.getByRole("checkbox")).toBeDisabled();
    });

    it("does not toggle when disabled", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        renderCheckbox({
            disabled: true,
            onChange,
        });

        await user.click(screen.getByRole("checkbox"));

        expect(screen.getByRole("checkbox")).not.toBeChecked();
        expect(onChange).not.toHaveBeenCalled();
    });

    it("supports required validation", () => {
        renderCheckbox({ required: true });

        const checkbox = screen.getByRole("checkbox");

        expect(checkbox).toBeRequired();
        expect(checkbox).toBeInvalid();
    });

    it("becomes valid when checked", async () => {
        const user = userEvent.setup();

        renderCheckbox({ required: true });

        const checkbox = screen.getByRole("checkbox");

        await user.click(checkbox);

        expect(checkbox).toBeValid();
    });

    it("exposes invalid state", () => {
        renderCheckbox({ invalid: true });

        expect(screen.getByRole("checkbox")).toHaveAttribute(
            "aria-invalid",
            "true"
        );
    });

    it("preserves explicit aria-invalid", () => {
        renderCheckbox({
            "aria-invalid": "spelling",
        });

        expect(screen.getByRole("checkbox")).toHaveAttribute(
            "aria-invalid",
            "spelling"
        );
    });

    it("prioritizes invalid prop", () => {
        renderCheckbox({
            invalid: true,
            "aria-invalid": false,
        });

        expect(screen.getByRole("checkbox")).toHaveAttribute(
            "aria-invalid",
            "true"
        );
    });

    it("supports error descriptions", () => {
        render(
            <>
                <Checkbox
                    label="Consent"
                    invalid
                    aria-describedby="consent-error"
                />

                <p id="consent-error">Consent is required.</p>
            </>
        );

        expect(
            screen.getByRole("checkbox")
        ).toHaveAccessibleDescription("Consent is required.");
    });

    it.each(["sm", "md", "lg"])(
        "supports size %s",
        (size) => {
            renderCheckbox({ size });

            expect(
                screen.getByRole("checkbox").closest("label")
            ).toHaveClass(`dh-checkbox--${size}`);
        }
    );

    it("falls back to medium size", () => {
        renderCheckbox({ size: "unknown" });

        expect(
            screen.getByRole("checkbox").closest("label")
        ).toHaveClass("dh-checkbox--md");
    });

    it("supports custom classes", () => {
        renderCheckbox({ className: "custom-checkbox" });

        expect(
            screen.getByRole("checkbox").closest("label")
        ).toHaveClass("custom-checkbox");
    });

    it("forwards the native input ref", () => {
        const ref = createRef();

        renderCheckbox({ ref });

        expect(ref.current).toBe(
            screen.getByRole("checkbox")
        );
    });

    it("supports callback refs", () => {
        const ref = vi.fn();

        renderCheckbox({ ref });

        expect(ref).toHaveBeenCalledWith(
            screen.getByRole("checkbox")
        );
    });

    it("supports keyboard focus and Space interaction", async () => {
        const user = userEvent.setup();

        renderCheckbox();

        await user.tab();

        const checkbox = screen.getByRole("checkbox");

        expect(checkbox).toHaveFocus();

        await user.keyboard(" ");

        expect(checkbox).toBeChecked();
    });

    it("skips disabled checkbox during tab navigation", async () => {
        const user = userEvent.setup();

        render(
            <>
                <Checkbox label="Consent" disabled />
                <button>Next</button>
            </>
        );

        await user.tab();

        expect(screen.getByRole("button")).toHaveFocus();
    });

    it("supports indeterminate state", () => {
        renderCheckbox({ indeterminate: true });

        expect(
            screen.getByRole("checkbox")
        ).toBePartiallyChecked();
    });

    it("updates indeterminate state after prop changes", () => {
        const { rerender } = render(
            <Checkbox label="Consent" indeterminate />
        );

        expect(
            screen.getByRole("checkbox")
        ).toBePartiallyChecked();

        rerender(
            <Checkbox
                label="Consent"
                indeterminate={false}
            />
        );

        expect(
            screen.getByRole("checkbox")
        ).not.toBePartiallyChecked();
    });

    it("preserves unchanged indeterminate prop after clicking", async () => {
        const user = userEvent.setup();

        renderCheckbox({ indeterminate: true });

        const checkbox = screen.getByRole("checkbox");

        await user.click(checkbox);

        expect(checkbox).toBePartiallyChecked();
    });

    it("preserves indeterminate state during keyboard interaction", async () => {
        const user = userEvent.setup();

        renderCheckbox({ indeterminate: true });

        await user.tab();
        await user.keyboard(" ");

        expect(
            screen.getByRole("checkbox")
        ).toBePartiallyChecked();
    });

    it("allows parent state to clear indeterminate after interaction", async () => {
        const user = userEvent.setup();

        function Example() {
            const [mixed, setMixed] = useState(true);
            const [checked, setChecked] = useState(false);

            return (
                <Checkbox
                    label="Select all"
                    checked={checked}
                    indeterminate={mixed}
                    onChange={(event) => {
                        setChecked(event.target.checked);
                        setMixed(false);
                    }}
                />
            );
        }

        render(<Example />);

        const checkbox = screen.getByRole("checkbox");

        await user.click(checkbox);

        expect(checkbox).toBeChecked();
        expect(checkbox).not.toBePartiallyChecked();
    });

    it("includes checked values in FormData", () => {
        render(
            <form aria-label="Consent form">
                <Checkbox
                    label="Consent"
                    name="consent"
                    value="accepted"
                    defaultChecked
                />
            </form>
        );

        const data = new FormData(screen.getByRole("form"));

        expect(data.get("consent")).toBe("accepted");
    });

    it("excludes unchecked values from FormData", () => {
        render(
            <form aria-label="Consent form">
                <Checkbox label="Consent" name="consent" />
            </form>
        );

        expect(
            new FormData(screen.getByRole("form")).has("consent")
        ).toBe(false);
    });

    it("excludes disabled checked values from FormData", () => {
        render(
            <form aria-label="Consent form">
                <Checkbox
                    label="Consent"
                    name="consent"
                    defaultChecked
                    disabled
                />
            </form>
        );

        expect(
            new FormData(screen.getByRole("form")).has("consent")
        ).toBe(false);
    });

    it("restores default checked state on form reset", async () => {
        const user = userEvent.setup();

        render(
            <form>
                <Checkbox label="Consent" defaultChecked />
                <button type="reset">Reset</button>
            </form>
        );

        const checkbox = screen.getByRole("checkbox");

        await user.click(checkbox);
        expect(checkbox).not.toBeChecked();

        await user.click(screen.getByRole("button"));

        expect(checkbox).toBeChecked();
    });

    it("integrates with React Hook Form", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<HookFormCheckbox onSubmit={onSubmit} />);

        await user.click(screen.getByRole("checkbox"));

        await user.click(
            screen.getByRole("button", { name: "Submit" })
        );

        expect(onSubmit).toHaveBeenCalledWith(
            { consent: true },
            expect.anything()
        );
    });
});
