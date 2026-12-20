import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataState,
  Empty,
  Field,
  PageHeader,
  Select,
  SmallButton,
  Table,
  Td,
  TextArea,
  Th,
} from "../../../components/ui";
import { AuthImage } from "../../../components/AuthImage";
import { api, uploadFile } from "../../../lib/api";
import {
  checkImage,
  fmtDateTime,
  fromLocalInput,
  toLocalInput,
} from "../../../lib/format";
import { messageOf } from "../../../lib/forms";
import { useAction, useFetch } from "../../../lib/useFetch";
import { useTranslation } from "react-i18next";
import i18n from "../../../i18n";

interface Post {
  id: string;
  kind: "news" | "announcement";
  title: string;
  slug: string;
  summary: string;
  body?: string;
  imageId: string | null;
  imageAlt: string;
  status: "draft" | "published";
  pinned: boolean;
  expiresAt: string | null;
  publishedAt: string | null;
}
interface Ev {
  id: string;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string | null;
  status: "draft" | "published";
}

function PostEditor({
  id,
  onClose,
}: {
  id: string | null;
  onClose: (changed: boolean) => void;
}) {
  const { t } = useTranslation();
  const cur = useFetch<Post>(id ? `/admin/site/posts/${id}` : null);
  const [f, setF] = useState({
    kind: "news",
    title: "",
    summary: "",
    body: "",
    imageId: null as string | null,
    imageAlt: "",
    status: "draft",
    pinned: false,
    expiresAt: "",
  });
  const [up, setUp] = useState(false);
  const [upErr, setUpErr] = useState("");
  const save = useAction();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const p = cur.data;
    if (p)
      setF({
        kind: p.kind,
        title: p.title,
        summary: p.summary,
        body: p.body ?? "",
        imageId: p.imageId,
        imageAlt: p.imageAlt,
        status: p.status,
        pinned: p.pinned,
        expiresAt: toLocalInput(p.expiresAt),
      });
  }, [cur.data]);
  const set = (k: keyof typeof f, v: unknown) => setF({ ...f, [k]: v });
  async function pick(list: FileList | null) {
    const file = list?.[0];
    if (!file) return;
    const problem = checkImage(file);
    setUpErr(problem ?? "");
    if (problem) return;
    setUp(true);
    try {
      set("imageId", (await uploadFile(file, "public")).id);
    } catch (e) {
      setUpErr(messageOf(e));
    } finally {
      setUp(false);
      if (input.current) input.current.value = "";
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = {
      kind: f.kind,
      title: f.title,
      summary: f.summary,
      body: f.body,
      imageId: f.imageId,
      imageAlt: f.imageAlt,
      status: f.status,
      pinned: f.pinned,
      expiresAt: fromLocalInput(f.expiresAt),
    };
    if (
      await save.run(() =>
        id
          ? api(`/admin/site/posts/${id}`, { method: "PATCH", body })
          : api("/admin/site/posts", { body }),
      )
    )
      onClose(true);
  }
  return (
    <Card title={id ? t("admin:x.edit_post") : t("admin:x.new_post")}>
      <DataState loading={!!id && cur.loading} error={cur.error}>
        <form onSubmit={submit} className="grid gap-4 lg:max-w-3xl" noValidate>
          <Select
            label={t("admin:x.type")}
            value={f.kind}
            onChange={(e) => set("kind", e.target.value)}
          >
            <option value="news">{t("admin:x.news_story_a_page_of_its_own")}</option>
            <option value="announcement">
              {t("admin:x.announcement_a_notice_students_parents_and")}
            </option>
          </Select>
          <Field
            label={t("admin:x.title")}
            value={f.title}
            error={save.fields.title}
            onChange={(e) => set("title", e.target.value)}
          />
          <Field
            label={t("admin:x.short_summary")}
            value={f.summary}
            error={save.fields.summary}
            hint={t("admin:x.shown_in_lists_and_on_the_home_page")}
            onChange={(e) => set("summary", e.target.value)}
          />
          <TextArea
            label={t("admin:x.full_text")}
            rows={9}
            value={f.body}
            error={save.fields.body}
            hint={t("admin:x.plain_text_a_blank_line_starts_a_new_paragraph")}
            onChange={(e) => set("body", e.target.value)}
          />
          <div>
            <p className="mb-1.5 text-sm font-medium">{t("admin:x.picture_optional")}</p>
            {f.imageId && (
              <div className="mb-3 flex items-start gap-3">
                <AuthImage
                  fileId={f.imageId}
                  alt={f.imageAlt || t("admin:x.chosen_picture")}
                  className="h-24 w-36 rounded object-cover"
                />
                <SmallButton
                  type="button"
                  tone="danger"
                  onClick={() => {
                    set("imageId", null);
                  }}
                >
                  {t("admin:x.remove_picture")}
                </SmallButton>
              </div>
            )}
            <input
              ref={input}
              type="file"
              aria-label={t("admin:x.choose_a_picture")}
              accept=".jpg,.jpeg,.png"
              disabled={up}
              onChange={(e) => pick(e.target.files)}
              className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium"
            />
            <p className="mt-1.5 text-sm text-muted">
              {t("admin:x.jpg_or_png_up_to_10_mb")}{up && t("admin:x.uploading")}
            </p>
            {upErr && (
              <div className="mt-2">
                <Alert tone="error">{upErr}</Alert>
              </div>
            )}
            {f.imageId && (
              <div className="mt-3">
                <Field
                  label={t("admin:x.describe_the_picture")}
                  value={f.imageAlt}
                  error={save.fields.imageAlt}
                  hint={t("admin:x.for_visitors_who_cannot_see_it_for_example")}
                  onChange={(e) => set("imageAlt", e.target.value)}
                />
              </div>
            )}
          </div>
          {f.kind === "announcement" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-brand-500"
                  checked={f.pinned}
                  onChange={(e) => set("pinned", e.target.checked)}
                />
                {t("admin:x.pin_to_the_top")}
              </label>
              <Field
                label={t("admin:x.stop_showing_on_optional")}
                type="datetime-local"
                value={f.expiresAt}
                onChange={(e) => set("expiresAt", e.target.value)}
              />
            </div>
          )}
          <Select
            label={t("admin:x.visibility")}
            value={f.status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="draft">
              {t("admin:x.draft_only_administrators_can_see_it")}
            </option>
            <option value="published">
              {t("admin:x.published_visible_on_the_website")}
            </option>
          </Select>
          {save.error && !Object.keys(save.fields).length && (
            <Alert tone="error">{save.error}</Alert>
          )}
          <div className="flex flex-wrap gap-3">
            <div className="w-40">
              <Button type="submit" loading={save.busy} disabled={up}>
                {t("admin:x.save_post")}
              </Button>
            </div>
            <button
              type="button"
              onClick={() => onClose(false)}
              className="rounded-lg border border-line px-4 py-2.5 font-medium"
            >
              {t("admin:x.cancel")}
            </button>
          </div>
        </form>
      </DataState>
    </Card>
  );
}

function EventEditor({
  ev,
  onClose,
}: {
  ev: Ev | null;
  onClose: (changed: boolean) => void;
}) {
  const { t } = useTranslation();
  const [f, setF] = useState({
    title: ev?.title ?? "",
    description: ev?.description ?? "",
    location: ev?.location ?? "",
    startsAt: toLocalInput(ev?.startsAt ?? null),
    endsAt: toLocalInput(ev?.endsAt ?? null),
    status: ev?.status ?? "draft",
  });
  const save = useAction();
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = {
      title: f.title,
      description: f.description,
      location: f.location,
      startsAt: fromLocalInput(f.startsAt) ?? "",
      endsAt: fromLocalInput(f.endsAt),
      status: f.status,
    };
    if (
      await save.run(() =>
        ev
          ? api(`/admin/site/events/${ev.id}`, { method: "PATCH", body })
          : api("/admin/site/events", { body }),
      )
    )
      onClose(true);
  }
  return (
    <Card title={ev ? t("admin:x.edit_event") : t("admin:x.new_event")}>
      <form onSubmit={submit} className="grid gap-4 lg:max-w-3xl" noValidate>
        <Field
          label={t("admin:x.title")}
          value={f.title}
          error={save.fields.title}
          onChange={(e) => set("title", e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t("admin:x.starts")}
            type="datetime-local"
            value={f.startsAt}
            error={save.fields.startsAt}
            onChange={(e) => set("startsAt", e.target.value)}
          />
          <Field
            label={t("admin:x.ends_optional")}
            type="datetime-local"
            value={f.endsAt}
            error={save.fields.endsAt}
            onChange={(e) => set("endsAt", e.target.value)}
          />
        </div>
        <Field
          label={t("admin:x.where")}
          value={f.location}
          onChange={(e) => set("location", e.target.value)}
        />
        <TextArea
          label={t("admin:x.details")}
          rows={5}
          value={f.description}
          onChange={(e) => set("description", e.target.value)}
        />
        <Select
          label={t("admin:x.visibility")}
          value={f.status}
          onChange={(e) => set("status", e.target.value)}
        >
          <option value="draft">{t("admin:x.draft_hidden")}</option>
          <option value="published">
            {t("admin:x.published_visible_students_parents_and_teachers")}
          </option>
        </Select>
        {save.error && !Object.keys(save.fields).length && (
          <Alert tone="error">{save.error}</Alert>
        )}
        <div className="flex flex-wrap gap-3">
          <div className="w-40">
            <Button type="submit" loading={save.busy}>
              {t("admin:x.save_event")}
            </Button>
          </div>
          <button
            type="button"
            onClick={() => onClose(false)}
            className="rounded-lg border border-line px-4 py-2.5 font-medium"
          >
            {t("admin:x.cancel")}
          </button>
        </div>
      </form>
    </Card>
  );
}

export default function NewsEvents() {
  const { t } = useTranslation("admin");
  const [tab, setTab] = useState<"posts" | "events">("posts");
  const posts = useFetch<Post[]>("/admin/site/posts");
  const events = useFetch<Ev[]>("/admin/site/events");
  const [editPost, setEditPost] = useState<string | null | undefined>(
    undefined,
  );
  const [editEv, setEditEv] = useState<Ev | null | undefined>(undefined);
  const act = useAction();
  async function del(path: string, name: string, reload: () => void) {
    if (
      window.confirm(t("admin:x.delete_name_this_cannot_be_undone", { name })) &&
      (await act.run(() => api(path, { method: "DELETE" })))
    )
      reload();
  }
  async function toggle(path: string, status: string, reload: () => void) {
    if (
      await act.run(() =>
        api(path, {
          method: "PATCH",
          body: { status: status === "published" ? "draft" : "published" },
        }),
      )
    )
      reload();
  }

  if (editPost !== undefined)
    return (
      <>
        <PageHeader title={t("admin:x.news_and_announcements")} />
        <PostEditor
          id={editPost}
          onClose={(c) => {
            setEditPost(undefined);
            if (c) posts.reload();
          }}
        />
      </>
    );
  if (editEv !== undefined)
    return (
      <>
        <PageHeader title={t("admin:x.events")} />
        <EventEditor
          ev={editEv}
          onClose={(c) => {
            setEditEv(undefined);
            if (c) events.reload();
          }}
        />
      </>
    );
  return (
    <>
      <PageHeader
        title={t("portal.newsEvents")}
        intro={t("portal.newsEventsIntro")}
      />
      <div role="tablist" className="mb-4 flex gap-2">
        {(["posts", "events"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${tab === t ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-white"}`}
          >
            {t === "posts" ? i18n.t("admin:x.news_and_announcements") : i18n.t("admin:x.events")}
          </button>
        ))}
      </div>
      {act.error && (
        <div className="mb-4">
          <Alert tone="error">{act.error}</Alert>
        </div>
      )}
      {tab === "posts" ? (
        <Card
          title={t("admin:x.posts")}
          action={
            <div className="w-32">
              <Button onClick={() => setEditPost(null)}>{t("admin:x.new_post")}</Button>
            </div>
          }
        >
          <DataState loading={posts.loading && !posts.data} error={posts.error}>
            {posts.data?.length ? (
              <Table>
                <thead>
                  <tr>
                    <Th>{t("admin:x.title")}</Th>
                    <Th>{t("admin:x.type")}</Th>
                    <Th>{t("admin:x.status")}</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {posts.data.map((p) => (
                    <tr key={p.id}>
                      <Td>
                        <div className="font-medium">{p.title}</div>
                        <div className="text-muted">
                          {p.publishedAt
                            ? t("admin:x.published_datetime", { dateTime: fmtDateTime(p.publishedAt) })
                            : t("admin:x.not_published")}
                        </div>
                      </Td>
                      <Td>
                        {p.kind === "news" ? t("admin:x.news") : t("admin:x.announcement")}
                        {p.pinned && (
                          <>
                            {" "}
                            <Badge tone="warn">{t("admin:x.pinned")}</Badge>
                          </>
                        )}
                      </Td>
                      <Td>
                        <Badge
                          tone={p.status === "published" ? "good" : "neutral"}
                        >
                          {p.status === "published" ? t("admin:x.published") : t("admin:x.draft")}
                        </Badge>
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        <span className="inline-flex gap-2">
                          <SmallButton onClick={() => setEditPost(p.id)}>
                            {t("admin:x.edit")}
                          </SmallButton>
                          <SmallButton
                            onClick={() =>
                              toggle(
                                `/admin/site/posts/${p.id}`,
                                p.status,
                                posts.reload,
                              )
                            }
                            disabled={act.busy}
                          >
                            {p.status === "published" ? t("admin:x.unpublish") : t("admin:x.publish")}
                          </SmallButton>
                          <SmallButton
                            tone="danger"
                            onClick={() =>
                              del(
                                `/admin/site/posts/${p.id}`,
                                p.title,
                                posts.reload,
                              )
                            }
                            disabled={act.busy}
                          >
                            {t("admin:x.delete")}
                          </SmallButton>
                        </span>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <Empty>{t("admin:x.no_posts_yet")}</Empty>
            )}
          </DataState>
        </Card>
      ) : (
        <Card
          title={t("admin:x.events")}
          action={
            <div className="w-32">
              <Button onClick={() => setEditEv(null)}>{t("admin:x.new_event")}</Button>
            </div>
          }
        >
          <DataState
            loading={events.loading && !events.data}
            error={events.error}
          >
            {events.data?.length ? (
              <Table>
                <thead>
                  <tr>
                    <Th>{t("admin:x.event")}</Th>
                    <Th>{t("admin:x.status")}</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {events.data.map((e) => (
                    <tr key={e.id}>
                      <Td>
                        <div className="font-medium">{e.title}</div>
                        <div className="text-muted">
                          {fmtDateTime(e.startsAt)}
                          {e.location ? ` · ${e.location}` : ""}
                        </div>
                      </Td>
                      <Td>
                        <Badge
                          tone={e.status === "published" ? "good" : "neutral"}
                        >
                          {e.status === "published" ? t("admin:x.published") : t("admin:x.draft")}
                        </Badge>
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        <span className="inline-flex gap-2">
                          <SmallButton onClick={() => setEditEv(e)}>
                            {t("admin:x.edit")}
                          </SmallButton>
                          <SmallButton
                            onClick={() =>
                              toggle(
                                `/admin/site/events/${e.id}`,
                                e.status,
                                events.reload,
                              )
                            }
                            disabled={act.busy}
                          >
                            {e.status === "published" ? t("admin:x.unpublish") : t("admin:x.publish")}
                          </SmallButton>
                          <SmallButton
                            tone="danger"
                            onClick={() =>
                              del(
                                `/admin/site/events/${e.id}`,
                                e.title,
                                events.reload,
                              )
                            }
                            disabled={act.busy}
                          >
                            {t("admin:x.delete")}
                          </SmallButton>
                        </span>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <Empty>{t("admin:x.no_events_yet")}</Empty>
            )}
          </DataState>
        </Card>
      )}
    </>
  );
}
