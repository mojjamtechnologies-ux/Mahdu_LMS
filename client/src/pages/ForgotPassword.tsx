import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { Alert, Button, Field } from "../components/ui";
import { api } from "../lib/api";
import { fieldErrors, messageOf } from "../lib/forms";
import PortalFooter from "../components/PortalFooter";
import { useTranslation } from "react-i18next";

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setFields({});
    try {
      await api("/auth/forgot-password", { body: { email }, auth: false });
      setSent(true);
    } catch (err) {
      setFields(fieldErrors(err));
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title={t("shared:x.reset_your_password")}
      intro={t("shared:x.enter_your_email_and_we_will_send_a_reset_link")}
    >
      {sent ? (
        <div className="space-y-5">
          <Alert tone="success">
            {t("shared:x.if_that_email_belongs_to_an_account_a_reset")}
          </Alert>
          <Link to="/login" className="font-medium text-brand-700 underline">
            {t("shared:x.back_to_sign_in")}
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {error && <Alert tone="error">{error}</Alert>}
          <Field
            label={t("shared:x.email")}
            type="email"
            autoComplete="username"
            value={email}
            error={fields.email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" loading={busy}>
            {t("shared:x.send_reset_link")}
          </Button>
          <p className="text-sm">
            <Link className="font-medium text-brand-700 underline" to="/login">
              {t("shared:x.back_to_sign_in")}
            </Link>
          </p>
        </form>
      )}
      <PortalFooter />
    </AuthLayout>
  );
}
