
import { createRef, useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import Switch from "./Switch";

function renderSwitch(props = {}) {
    return render(
        <Switch label="Enable notifications" {...props} />
    );
}

function ControlledSwitch() {
    const [checked, setChecked] = useState(false);

    return (
        <Switch
            label="Enable notifications"
            checked={checked}
            onChange={(event) => {
                setChecked(event.target.checked);
            }}
        />
    );
}

function HookFormSwitch({ onSubmit }) {
    const { register, handleSubmit } = useForm({
        defaultValues: {
            notifications: false,
        },
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Switch
                label="Enable notifications"
                {...register("notifications")}
            />

            <button type="submit">Submit</button>
        </form>
    );
}

describe("Switch", () => {
    it("exposes switch semantics", () => {
        renderSwitch();

        expect(
            screen.getByRole("switch", {
                name: "Enable notifications",
            })
        ).toBeInTheDocument();
    });

    it("uses a native checkbox input", () => {
        renderSwitch();

        expect(screen.getByRole("switch")).toHaveAttribute(
            "type",
            "checkbox"
        );
    });

    it("does not expose checkbox role instead of switch", () => {
        renderSwitch();

        expect(
            screen.queryByRole("checkbox")
        ).not.toBeInTheDocument();
    });

    it("is OFF by default", () => {
        renderSwitch();

        expect(screen.getByRole("switch")).not.toBeChecked();
    });

    it("supports defaultChecked", () => {
        renderSwitch({ defaultChecked: true });

        expect(screen.getByRole("switch")).toBeChecked();
    });

    it("supports controlled checked state", () => {
        renderSwitch({
            checked: true,
            onChange: vi.fn(),
        });

        expect(screen.getByRole("switch")).toBeChecked();
    });

    it("updates controlled state", async () => {
        const user = userEvent.setup();

        render(<ControlledSwitch />);

        const control = screen.getByRole("switch");

        await user.click(control);
        expect(control).toBeChecked();

        await user.click(control);
        expect(control).not.toBeChecked();
    });

    it("updates uncontrolled state", async () => {
        const user = userEvent.setup();

        renderSwitch();

        const control = screen.getByRole("switch");

        await user.click(control);
        expect(control).toBeChecked();

        await user.click(control);
        expect(control).not.toBeChecked();
    });

    it("invokes onChange exactly once per interaction", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        renderSwitch({ onChange });

        await user.click(screen.getByRole("switch"));

        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("supports label interaction", async () => {
        const user = userEvent.setup();

        renderSwitch();

        await user.click(
            screen.getByText("Enable notifications")
        );

        expect(screen.getByRole("switch")).toBeChecked();
    });

    it("generates unique IDs", () => {
        render(
            <>
                <Switch label="First" />
                <Switch label="Second" />
            </>
        );

        const [first, second] = screen.getAllByRole("switch");

        expect(first.id).not.toBe("");
        expect(second.id).not.toBe("");
        expect(first.id).not.toBe(second.id);
    });

    it("supports explicit IDs", () => {
        renderSwitch({ id: "notifications" });

        expect(screen.getByRole("switch")).toHaveAttribute(
            "id",
            "notifications"
        );
    });

    it("supports accessible names without visible labels", () => {
        render(<Switch aria-label="Notifications" />);

        expect(
            screen.getByRole("switch", {
                name: "Notifications",
            })
        ).toBeInTheDocument();
    });

    it("supports disabled OFF state", () => {
        renderSwitch({ disabled: true });

        const control = screen.getByRole("switch");

        expect(control).toBeDisabled();
        expect(control).not.toBeChecked();
    });

    it("supports disabled ON state", () => {
        renderSwitch({
            disabled: true,
            defaultChecked: true,
        });

        const control = screen.getByRole("switch");

        expect(control).toBeDisabled();
        expect(control).toBeChecked();
    });

    it("inherits disabled fieldset state", () => {
        render(
            <fieldset disabled>
                <Switch label="Notifications" />
            </fieldset>
        );

        expect(screen.getByRole("switch")).toBeDisabled();
    });

    it("does not toggle when disabled", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        renderSwitch({ disabled: true, onChange });

        await user.click(screen.getByRole("switch"));

        expect(screen.getByRole("switch")).not.toBeChecked();
        expect(onChange).not.toHaveBeenCalled();
    });

    it("supports native required validation", () => {
        renderSwitch({ required: true });

        const control = screen.getByRole("switch");

        expect(control).toHaveAttribute("required");
        expect(control).toBeInvalid();
    });

    it("becomes valid when enabled", async () => {
        const user = userEvent.setup();

        renderSwitch({ required: true });

        await user.click(screen.getByRole("switch"));

        expect(screen.getByRole("switch")).toBeValid();
    });

    it("exposes invalid state", () => {
        renderSwitch({ invalid: true });

        expect(screen.getByRole("switch")).toHaveAttribute(
            "aria-invalid",
            "true"
        );
    });

    it("preserves explicit aria-invalid", () => {
        renderSwitch({
            "aria-invalid": "spelling",
        });

        expect(screen.getByRole("switch")).toHaveAttribute(
            "aria-invalid",
            "spelling"
        );
    });

    it("prioritizes invalid prop", () => {
        renderSwitch({
            invalid: true,
            "aria-invalid": false,
        });

        expect(screen.getByRole("switch")).toHaveAttribute(
            "aria-invalid",
            "true"
        );
    });

    it("supports accessible error descriptions", () => {
        render(
            <>
                <Switch
                    label="Notifications"
                    invalid
                    aria-describedby="switch-error"
                />

                <p id="switch-error">Review this setting.</p>
            </>
        );

        expect(
            screen.getByRole("switch")
        ).toHaveAccessibleDescription("Review this setting.");
    });

    it.each(["sm", "md", "lg"])(
        "supports size %s",
        (size) => {
            renderSwitch({ size });

            expect(
                screen.getByRole("switch").closest("label")
            ).toHaveClass(`dh-switch--${size}`);
        }
    );

    it("falls back to medium size", () => {
        renderSwitch({ size: "unknown" });

        expect(
            screen.getByRole("switch").closest("label")
        ).toHaveClass("dh-switch--md");
    });

    it("supports custom classes", () => {
        renderSwitch({ className: "custom-switch" });

        expect(
            screen.getByRole("switch").closest("label")
        ).toHaveClass("custom-switch");
    });

    it("forwards native input ref", () => {
        const ref = createRef();

        renderSwitch({ ref });

        expect(ref.current).toBe(screen.getByRole("switch"));
    });

    it("forwards native attributes", () => {
        renderSwitch({
            name: "notifications",
            value: "enabled",
        });

        expect(screen.getByRole("switch")).toHaveAttribute(
            "name",
            "notifications"
        );

        expect(screen.getByRole("switch")).toHaveAttribute(
            "value",
            "enabled"
        );
    });

    it("supports keyboard focus", async () => {
        const user = userEvent.setup();

        renderSwitch();

        await user.tab();

        expect(screen.getByRole("switch")).toHaveFocus();
    });

    it("supports Space keyboard interaction", async () => {
        const user = userEvent.setup();

        renderSwitch();

        await user.tab();
        await user.keyboard(" ");

        expect(screen.getByRole("switch")).toBeChecked();

        await user.keyboard(" ");

        expect(screen.getByRole("switch")).not.toBeChecked();
    });

    it("skips disabled switch during tab navigation", async () => {
        const user = userEvent.setup();

        render(
            <>
                <Switch label="Disabled" disabled />
                <button>Next</button>
            </>
        );

        await user.tab();

        expect(screen.getByRole("button")).toHaveFocus();
    });

    it("includes enabled values in FormData", () => {
        render(
            <form aria-label="Settings form">
                <Switch
                    label="Notifications"
                    name="notifications"
                    value="enabled"
                    defaultChecked
                />
            </form>
        );

        const data = new FormData(screen.getByRole("form"));

        expect(data.get("notifications")).toBe("enabled");
    });

    it("excludes OFF values from FormData", () => {
        render(
            <form aria-label="Settings form">
                <Switch
                    label="Notifications"
                    name="notifications"
                />
            </form>
        );

        expect(
            new FormData(screen.getByRole("form")).has(
                "notifications"
            )
        ).toBe(false);
    });

    it("excludes disabled ON values from FormData", () => {
        render(
            <form aria-label="Settings form">
                <Switch
                    label="Notifications"
                    name="notifications"
                    defaultChecked
                    disabled
                />
            </form>
        );

        expect(
            new FormData(screen.getByRole("form")).has(
                "notifications"
            )
        ).toBe(false);
    });

    it("restores default state on native form reset", async () => {
        const user = userEvent.setup();

        render(
            <form>
                <Switch
                    label="Notifications"
                    defaultChecked
                />

                <button type="reset">Reset</button>
            </form>
        );

        const control = screen.getByRole("switch");

        await user.click(control);
        expect(control).not.toBeChecked();

        await user.click(screen.getByRole("button"));

        expect(control).toBeChecked();
    });

    it("integrates with React Hook Form", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<HookFormSwitch onSubmit={onSubmit} />);

        await user.click(screen.getByRole("switch"));

        await user.click(
            screen.getByRole("button", { name: "Submit" })
        );

        expect(onSubmit).toHaveBeenCalledWith(
            { notifications: true },
            expect.anything()
        );
    });
});
