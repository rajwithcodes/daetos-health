import { useState } from "react";
import { Search, Mail, Check, LockKeyhole } from "lucide-react";

import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import PasswordInput from "../../../components/ui/PasswordInput";
import Textarea from "../../../components/ui/Textarea";

const CONTROL_SIZES = ["sm", "md", "lg", "xl"];

function DemoField({ id, label, error, children }) {
    return (
        <div className="dh-playground__field">
            <label htmlFor={id}>{label}</label>

            {children}

            {error && (
                <p
                    id={`${id}-error`}
                    className="dh-playground__field-error"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

function FormControlsPlayground({ Section, onSubmit }) {
    const [controlledValue, setControlledValue] = useState("");

    return (
        <>
            {/* Input states */}

            <Section
                title="Input states"
                description="Verify editing, icons, validation and disabled behavior."
            >
                <div className="dh-playground__fields">
                    <DemoField
                        id="demo-input-normal"
                        label="Patient name"
                    >
                        <Input
                            id="demo-input-normal"
                            placeholder="Enter patient name"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-input-search"
                        label="Search patients"
                    >
                        <Input
                            id="demo-input-search"
                            type="search"
                            leftIcon={<Search />}
                            placeholder="Search by name or UHID"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-input-email"
                        label="Email address"
                    >
                        <Input
                            id="demo-input-email"
                            type="email"
                            autoComplete="email"
                            leftIcon={<Mail />}
                            rightIcon={<Check />}
                            defaultValue="demo@daetos.test"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-input-disabled"
                        label="Disabled"
                    >
                        <Input
                            id="demo-input-disabled"
                            disabled
                            defaultValue="Unavailable"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-input-readonly"
                        label="Read-only UHID"
                    >
                        <Input
                            id="demo-input-readonly"
                            readOnly
                            defaultValue="DH-000001"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-input-invalid"
                        label="Patient name"
                        error="Patient name is required."
                    >
                        <Input
                            id="demo-input-invalid"
                            invalid
                            aria-describedby="demo-input-invalid-error"
                            placeholder="Enter patient name"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-input-controlled"
                        label="Controlled input"
                    >
                        <Input
                            id="demo-input-controlled"
                            value={controlledValue}
                            onChange={(event) => {
                                setControlledValue(event.target.value);
                            }}
                            placeholder="Start typing"
                        />


                        <span className="dh-playground__field-hint">
                            Characters: {controlledValue.length}
                        </span>
                    </DemoField>
                </div>
            </Section>

            {/* Input sizes */}

            <Section
                title="Input sizes"
                description="Compare all four control sizes."
            >
                <div className="dh-playground__fields">
                    {CONTROL_SIZES.map((size) => (
                        <DemoField
                            key={size}
                            id={`demo-input-${size}`}
                            label={`Size ${size.toUpperCase()}`}
                        >
                            <Input
                                id={`demo-input-${size}`}
                                size={size}
                                leftIcon={<Search />}
                                placeholder="Search patients"
                            />
                        </DemoField>
                    ))}
                </div>
            </Section>

            {/* PasswordInput states */}

            <Section
                title="Password input"
                description="Verify visibility toggle and authentication control states."
            >
                <div className="dh-playground__fields">
                    <DemoField
                        id="demo-password-normal"
                        label="Password"
                    >
                        <PasswordInput
                            id="demo-password-normal"
                            leftIcon={<LockKeyhole />}
                            defaultValue="DaetosDemo123"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-password-disabled"
                        label="Disabled password"
                    >
                        <PasswordInput
                            id="demo-password-disabled"
                            disabled
                            defaultValue="DemoPassword"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-password-readonly"
                        label="Read-only password"
                    >
                        <PasswordInput
                            id="demo-password-readonly"
                            readOnly
                            defaultValue="DemoPassword"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-password-invalid"
                        label="Invalid password"
                        error="Password is required."
                    >
                        <PasswordInput
                            id="demo-password-invalid"
                            invalid
                            aria-describedby="demo-password-invalid-error"
                            placeholder="Enter password"
                        />
                    </DemoField>
                </div>
            </Section>

            {/* PasswordInput sizes */}

            <Section
                title="Password input sizes"
                description="Check visibility button alignment."
            >
                <div className="dh-playground__fields">
                    {CONTROL_SIZES.map((size) => (
                        <DemoField
                            key={size}
                            id={`demo-password-${size}`}
                            label={`Size ${size.toUpperCase()}`}
                        >
                            <PasswordInput
                                id={`demo-password-${size}`}
                                size={size}
                                placeholder="Enter password"
                            />
                        </DemoField>
                    ))}
                </div>
            </Section>

            {/* Textarea states */}

            <Section
                title="Textarea states"
                description="Verify multiline editing, resizing and validation."
            >
                <div className="dh-playground__fields">
                    <DemoField
                        id="demo-textarea-normal"
                        label="Patient address"
                    >
                        <Textarea
                            id="demo-textarea-normal"
                            placeholder="Enter residential address"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-textarea-readonly"
                        label="Read-only remarks"
                    >
                        <Textarea
                            id="demo-textarea-readonly"
                            readOnly
                            defaultValue="Example remarks for the development environment."
                        />
                    </DemoField>

                    <DemoField
                        id="demo-textarea-disabled"
                        label="Disabled notes"
                    >
                        <Textarea
                            id="demo-textarea-disabled"
                            disabled
                            defaultValue="Editing unavailable."
                        />
                    </DemoField>

                    <DemoField
                        id="demo-textarea-invalid"
                        label="Reason for visit"
                        error="Reason for visit is required."
                    >
                        <Textarea
                            id="demo-textarea-invalid"
                            invalid
                            aria-describedby="demo-textarea-invalid-error"
                            placeholder="Describe reason for visit"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-textarea-fixed"
                        label="Fixed height"
                    >
                        <Textarea
                            id="demo-textarea-fixed"
                            resize="none"
                            rows={3}
                            placeholder="Resizing is disabled"
                        />
                    </DemoField>
                </div>
            </Section>

            {/* Textarea sizes */}

            <Section
                title="Textarea sizes"
                description="Compare typography and internal spacing."
            >
                <div className="dh-playground__fields">
                    {CONTROL_SIZES.map((size) => (
                        <DemoField
                            key={size}
                            id={`demo-textarea-${size}`}
                            label={`Size ${size.toUpperCase()}`}
                        >
                            <Textarea
                                id={`demo-textarea-${size}`}
                                size={size}
                                rows={2}
                                placeholder="Enter remarks"
                            />
                        </DemoField>
                    ))}
                </div>
            </Section>

            {/* Native form interaction */}

            <Section
                title="Form control interactions"
                description="Verify native form submission and password visibility behavior using fictional data."
            >
                <form
                    className="dh-playground__fields"
                    onSubmit={onSubmit}
                >
                    <DemoField
                        id="demo-form-email"
                        label="Email address"
                    >
                        <Input
                            id="demo-form-email"
                            name="email"
                            type="email"
                            autoComplete="username"
                            defaultValue="demo@daetos.test"
                            required
                        />
                    </DemoField>

                    <DemoField
                        id="demo-form-password"
                        label="Password"
                    >
                        <PasswordInput
                            id="demo-form-password"
                            name="password"
                            defaultValue="DaetosDemo123"
                            required
                        />
                    </DemoField>

                    <DemoField
                        id="demo-form-remarks"
                        label="Remarks"
                    >
                        <Textarea
                            id="demo-form-remarks"
                            name="remarks"
                            rows={3}
                            placeholder="Optional remarks"
                        />
                    </DemoField>

                    <Button type="submit" fullWidth>
                        Submit demo form
                    </Button>
                </form>
            </Section>
        </>
    );
}

export default FormControlsPlayground;