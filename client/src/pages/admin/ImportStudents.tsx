import { useState, type ChangeEvent } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  PageHeader,
  SmallButton,
  Table,
  Td,
  TextArea,
  Th,
} from "../../components/ui";
import { api, downloadFromApi } from "../../lib/api";
import type { ImportResult } from "../../lib/types";
import { useAction } from "../../lib/useFetch";
import { useTranslation } from "react-i18next";

export default function ImportStudents() {
  const { t } = useTranslation("admin");
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const check = useAction();
  const run = useAction();
  const dl = useAction();

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name);
    setResult(null);
    setCsv(await f.text());
  }
  const post = (dryRun: boolean) => async () => {
    setResult(
      await api<ImportResult>("/students/import", { body: { csv, dryRun } }),
    );
  };

  return (
    <>
      <PageHeader
        title={t("importStudents.title")}
        intro={t("importStudents.intro")}
      />
      <div className="space-y-6">
        <Card title={t("importStudents.prepare")}>
          <p className="mb-3 text-sm">{t("importStudents.columns")}</p>
          <SmallButton
            onClick={() =>
              dl.run(() =>
                downloadFromApi(
                  "/students/import/template",
                  "students-template.csv",
                ),
              )
            }
          >
            {t("importStudents.template")}
          </SmallButton>
          {dl.error && (
            <div className="mt-3">
              <Alert tone="error">{dl.error}</Alert>
            </div>
          )}
        </Card>
        <Card title={t("importStudents.choose")}>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={pick}
            className="block text-sm"
          />
          {fileName && <p className="mt-2 text-sm text-muted">{fileName}</p>}
          <div className="mt-4">
            <TextArea
              label={t("importStudents.paste")}
              rows={5}
              value={csv}
              onChange={(e) => {
                setCsv(e.target.value);
                setResult(null);
              }}
            />
          </div>
          <div className="mt-4 max-w-xs">
            <Button
              loading={check.busy}
              disabled={!csv.trim()}
              onClick={() => check.run(post(true))}
            >
              {t("importStudents.check")}
            </Button>
          </div>
          {check.error && (
            <div className="mt-3">
              <Alert tone="error">{check.error}</Alert>
            </div>
          )}
        </Card>

        {result && !result.dryRun && (
          <Alert tone="success">
            {t("importStudents.created", {
              count: result.imported,
              accepted: result.emailsAccepted,
            })}
          </Alert>
        )}
        {result?.dryRun && (
          <Card title={t("importStudents.result")}>
            <p className="mb-3">
              {t("admin:x.validrows_of_totalrows_lines_are_fine", { validRows: result.validRows, totalRows: result.totalRows })}
              {result.errorRows ? (
                <>
                  , <Badge tone="bad">{t("admin:x.errorrows_need_fixing", { errorRows: result.errorRows })}</Badge>
                </>
              ) : (
                ""
              )}
              .
            </p>
            {!!result.errors.length && (
              <Table>
                <thead>
                  <tr>
                    <Th>{t("importStudents.line")}</Th>
                    <Th>{t("importStudents.field")}</Th>
                    <Th>{t("importStudents.problem")}</Th>
                  </tr>
                </thead>
                <tbody>
                  {result.errors.map((e, i) => (
                    <tr key={i}>
                      <Td>{e.row}</Td>
                      <Td>{e.field}</Td>
                      <Td>{e.message}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            {result.moreErrors > 0 && (
              <p className="mt-2 text-sm text-muted">
                {t("importStudents.moreProblems", { count: result.moreErrors })}
              </p>
            )}
            {result.canImport ? (
              <div className="mt-4 max-w-xs">
                <Button
                  loading={run.busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        t("importStudents.confirmCreate", {
                          count: result.totalRows,
                        }),
                      )
                    )
                      run.run(post(false));
                  }}
                >
                  {t("importStudents.createCount", { count: result.totalRows })}
                </Button>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">
                {t("importStudents.fixLines")}
              </p>
            )}
            {run.error && (
              <div className="mt-3">
                <Alert tone="error">{run.error}</Alert>
              </div>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
