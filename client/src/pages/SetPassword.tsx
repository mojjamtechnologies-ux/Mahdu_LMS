import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { Alert, Button, Field } from "../components/ui";
import { api } from "../lib/api";
import { fieldErrors, messageOf } from "../lib/forms";
import PortalFooter from "../components/PortalFooter";
import { useTranslation } from "react-i18next";

// One component serves both "activate account" and "reset password": same form, different endpoint and wording.
export default function SetPassword({ mode }: { mode: "activate" | "reset" }) {
  const { t } = useTranslation();
  const token = useSearchParams()[0].get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const copy =
    mode === "activate"
      ? {
          title: t("shared:x.activate_your_account"),
          intro: t("shared:x.choose_a_password_to_finish_setting_up_your"),
          action: t("shared:x.activate_account"),
          path: "/auth/activate",
        }
      : {
          title: t("shared:x.choose_a_new_password"),
          intro: t("shared:x.you_will_be_signed_out_of_all_devices_after_this"),
          action: t("shared:x.save_new_password"),
          path: "/auth/reset-password",
        };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setFields({});
    if (password !== confirm) {
      setFields({ confirm: t("shared:x.the_two_passwords_do_not_match") });
      return;
    }
    setBusy(true);
    try {
      await api(copy.path, { body: { token, password }, auth: false });
      setDone(true);
    } catch (err) {
      setFields(fieldErrors(err));
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout title={copy.title}>
        <Alert tone="error">
          {t("shared:x.this_link_is_incomplete_open_the_full_link_from")}
        </Alert>
      </AuthLayout>
    );
  }
  if (done) {
    return (
      <AuthLayout
        title={mode === "activate" ? t("shared:x.account_activated") : t("shared:x.password_changed")}
      >
        <div className="space-y-5">
          <Alert tone="success">
            {t("shared:x.you_can_now_sign_in_with_your_new_password")}
          </Alert>
          <Link
            to="/login"
            className="block rounded-lg bg-brand-500 px-4 py-2.5 text-center font-semibold text-white hover:bg-brand-600"
          >
            {t("shared:x.go_to_sign_in")}
          </Link>
        </div>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title={copy.title} intro={copy.intro}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Field
          label={t("shared:x.new_password")}
          type="password"
          autoComplete="new-password"
          value={password}
          error={fields.password}
          hint={t("shared:x.at_least_10_characters_with_a_letter_and_a")}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Field
          label={t("shared:x.confirm_password")}
          type="password"
          autoComplete="new-password"
          value={confirm}
          error={fields.confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        <Button type="submit" loading={busy}>
          {copy.action}
        </Button>
      </form>
      <PortalFooter />
    </AuthLayout>
  );
}
