import Image from "next/image";
import Link from "next/link";
import CopyLinkButton from "@/src/components/portfolio/CopyLinkButton";
import MarkdownContent from "@/src/components/portfolio/MarkdownContent";
import { normalizeImageUrl } from "@/src/lib/media/normalize";
import { projectMedia } from "@/src/lib/project-media";
import type { About, Blog, Experience, Project, Skill } from "@/src/lib/types";

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="section-label">
      <span>{"//"}</span>
      {children}
    </div>
  );
}

function resolveProjectImage(project: Project): string {
  const custom = normalizeImageUrl(project.imageUrl);
  if (custom) return custom;
  return projectMedia[project.slug] ?? "";
}

function safeHref(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "#";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return "#";
  }
  return "#";
}

export function HomeDashboard({
  about,
  projects,
  blogs,
  experienceCount,
  skillsCount,
}: {
  about: About | null;
  projects: Project[];
  blogs: Blog[];
  experienceCount: number;
  skillsCount: number;
}) {
  const featured = projects.filter((p) => p.featured);
  const highlightedProjects = (featured.length > 0 ? featured : projects).slice(0, 2);
  const recentBlogs = blogs.slice(0, 4);
  const avatarSrc = normalizeImageUrl(about?.avatarUrl);

  return (
    <div className="motd-dashboard">
      {/* Top Status Strip */}
      <div className="motd-status-bar">
        <span className="motd-kicker">
          <span>{"//"}</span> system overview
        </span>
        {about?.availability?.label && (
          <span className="availability">
            <i />
            {about.availability.label}
          </span>
        )}
      </div>

      {/* Neofetch / Identity Hero */}
      <div className="motd-hero">
        <div className="motd-spec-card">
          <div className="motd-identity">
            {avatarSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarSrc}
                alt={about?.displayName ?? "Profile avatar"}
                className="motd-avatar-img"
              />
            ) : (
              <div className="about-avatar" aria-hidden="true">
                {(about?.displayName ?? "A").charAt(0)}
                <span>.</span>
              </div>
            )}
            <div className="motd-identity-text">
              <h1>{about?.displayName ?? "Aryan Sewani"}</h1>
              <p>{about?.headline ?? "Full-stack developer building useful software."}</p>
            </div>
          </div>

          <dl className="motd-specs">
            <div>
              <dt>host</dt>
              <dd>{about?.handle ? `${about.handle}@portfolio` : "aryan21@portfolio"}</dd>
            </div>
            {about?.currentlyWorkingOn && (
              <div>
                <dt>current</dt>
                <dd>{about.currentlyWorkingOn}</dd>
              </div>
            )}
            {about?.location && (
              <div>
                <dt>location</dt>
                <dd>
                  {about.location}
                  {about.timezone ? ` · ${about.timezone}` : ""}
                </dd>
              </div>
            )}
            <div>
              <dt>workspace</dt>
              <dd>
                {projects.length} projects · {blogs.length} posts · {experienceCount} roles · {skillsCount} skills
              </dd>
            </div>
          </dl>
        </div>

        <div className="motd-intro-col">
          <p className="motd-bio">
            {about?.shortBio ??
              "Full-stack developer interested in backend systems, software architecture, and Linux."}
          </p>

          <div className="motd-quick-nav">
            <Link href="/resume" className="motd-primary-btn">
              ./resume (quick view) <span aria-hidden="true">-&gt;</span>
            </Link>
            <Link href="/projects" className="motd-nav-pill">
              ./projects/
            </Link>
            <Link href="/blogs" className="motd-nav-pill">
              ./blogs/
            </Link>
            <Link href="/experience" className="motd-nav-pill">
              ./experience/
            </Link>
            <Link href="/skills" className="motd-nav-pill">
              ./skills/
            </Link>
            <Link href="/about" className="motd-nav-pill">
              ./about/
            </Link>
          </div>

          {about && (
            <div className="inline-links motd-links">
              <a href={`mailto:${about.email}`}>
                email <span aria-hidden="true">-&gt;</span>
              </a>
              {about.socialLinks.map((link) => (
                <a href={safeHref(link.url)} key={link.label} target="_blank" rel="noreferrer">
                  {link.label.toLowerCase()} <span aria-hidden="true">-&gt;</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Featured Projects Strip */}
      <section className="motd-section">
        <div className="motd-section-head">
          <SectionLabel>featured projects</SectionLabel>
          <Link href="/projects" className="motd-more-link">
            ls projects/ ({projects.length}) <span aria-hidden="true">-&gt;</span>
          </Link>
        </div>

        {highlightedProjects.length > 0 ? (
          <div className="project-grid">
            {highlightedProjects.map((project, index) => {
              const image = resolveProjectImage(project);
              return (
                <Link
                  href={`/projects/${project.slug}`}
                  className="project-card"
                  key={project.id}
                >
                  {image && (
                    <Image
                      className="project-image"
                      src={image}
                      alt={`${project.title} preview`}
                      width={900}
                      height={500}
                      unoptimized={!image.startsWith("/")}
                    />
                  )}
                  <div className="project-top">
                    <span className="dim">
                      {String(index + 1).padStart(2, "0")}
                      {project.featured ? " · FEATURED" : ""}
                    </span>
                    <span className="card-arrow" aria-hidden="true">
                      -&gt;
                    </span>
                  </div>
                  <h3>{project.title}</h3>
                  <p>{project.summary}</p>
                  <div className="tag-row">
                    {project.tags.slice(0, 4).map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState message="no published projects yet." />
        )}
      </section>

      {/* Latest Writing Strip */}
      <section className="motd-section">
        <div className="motd-section-head">
          <SectionLabel>latest writing</SectionLabel>
          <Link href="/blogs" className="motd-more-link">
            ls blogs/ ({blogs.length}) <span aria-hidden="true">-&gt;</span>
          </Link>
        </div>

        {recentBlogs.length > 0 ? (
          <div className="blog-list">
            {recentBlogs.map((blog) => (
              <Link className="blog-row" key={blog.id} href={`/blogs/${blog.slug}`}>
                <span className="blog-date">{formatDate(blog.publishedAt)}</span>
                <strong>{blog.title}</strong>
                <span className="blog-meta">
                  {blog.isTech ? "tech" : blog.tags[0] ?? "notes"} / {blog.readingTimeMinutes} min
                </span>
                <span className="card-arrow" aria-hidden="true">
                  -&gt;
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState message="no published writing yet." />
        )}
      </section>
    </div>
  );
}

export function DirectoryOutput() {
  return (
    <div className="directory-list">
      <Link href="/about">
        <span>./</span>about/
      </Link>
      <Link href="/skills">
        <span>./</span>skills/
      </Link>
      <Link href="/projects">
        <span>./</span>projects/
      </Link>
      <Link href="/experience">
        <span>./</span>experience/
      </Link>
      <Link href="/blogs">
        <span>./</span>blogs/
      </Link>
      <Link href="/resume">
        <span>./</span>resume
      </Link>
    </div>
  );
}

export function AboutOutput({ about }: { about: About | null }) {
  if (!about) return <EmptyState message="about data is not available." />;
  const avatarSrc = normalizeImageUrl(about.avatarUrl);

  return (
    <div className="about-output">
      {avatarSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarSrc}
          alt={about.displayName}
          className="about-avatar-img"
        />
      ) : (
        <div className="about-avatar" aria-hidden="true">
          {about.displayName.charAt(0)}
          <span>.</span>
        </div>
      )}
      <div className="about-copy">
        <p className="output-intro">{about.shortBio}</p>
        <p>{about.longBio}</p>
        <div className="about-meta">
          <span>
            {about.location} / {about.timezone}
          </span>
          <span className="availability">
            <i />
            {about.availability.label}
          </span>
        </div>
        <div className="inline-links">
          <a href={`mailto:${about.email}`}>
            email <span aria-hidden="true">-&gt;</span>
          </a>
          {about.socialLinks.map((link) => (
            <a href={safeHref(link.url)} key={link.label} target="_blank" rel="noreferrer">
              {link.label.toLowerCase()} <span aria-hidden="true">-&gt;</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkillsOutput({ skills }: { skills: Skill[] }) {
  return (
    <div className="skills-list">
      {skills.map((skill, index) => (
        <div className="skill-row" key={skill.id}>
          <span className="dim">{String(index + 1).padStart(2, "0")}</span>
          <strong>{skill.name}</strong>
          <span>{skill.category}</span>
          <small>{skill.tools.join(" / ")}</small>
        </div>
      ))}
    </div>
  );
}

export function ExperienceOutput({ entries }: { entries: Experience[] }) {
  return (
    <div className="experience-list">
      {entries.map((entry) => (
        <article className="experience-item" key={entry.id}>
          <div className="experience-date">{formatPeriod(entry.startDate, entry.endDate)}</div>
          <div>
            <h3>
              {entry.role} <span>/ {entry.company}</span>
            </h3>
            <p>{entry.summary}</p>
            <ul>
              {entry.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
            <div className="tag-row">
              {entry.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <div className="project-grid">
      {projects.map((project, index) => {
        const image = resolveProjectImage(project);
        return (
          <article className="project-card" key={project.id}>
            {image && (
              <Image
                className="project-image"
                src={image}
                alt={`${project.title} project screenshot`}
                width={900}
                height={500}
                unoptimized={!image.startsWith("/")}
              />
            )}
            <div className="project-top">
              <span className="dim">{String(index + 1).padStart(2, "0")}</span>
              <span className="card-arrow" aria-hidden="true">
                -&gt;
              </span>
            </div>
            <h3>{project.title}</h3>
            <p>{project.summary}</p>
            <div className="tag-row">
              {project.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <Link className="text-action" href={`/projects/${project.slug}`}>
              read project <span aria-hidden="true">-&gt;</span>
            </Link>
          </article>
        );
      })}
    </div>
  );
}

export function ProjectDetail({ project }: { project: Project }) {
  const image = resolveProjectImage(project);
  return (
    <article className="detail-output">
      {image && (
        <Image
          className="detail-image"
          src={image}
          alt={`${project.title} project screenshot`}
          width={1200}
          height={680}
          priority
          unoptimized={!image.startsWith("/")}
        />
      )}
      <div className="detail-kicker">
        <span>PROJECT</span>
        <span>{project.role}</span>
      </div>
      <h2>{project.title}</h2>
      <p className="detail-lede">{project.summary}</p>
      <MarkdownContent content={project.content} />
      <div className="tag-row">
        {project.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
      {project.links.length > 0 && (
        <div className="detail-actions">
          {project.links.map((link) => (
            <a href={safeHref(link)} key={link} target="_blank" rel="noreferrer">
              {linkLabel(link)} <span aria-hidden="true">-&gt;</span>
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

export function BlogList({ blogs }: { blogs: Blog[] }) {
  return (
    <div className="blog-list">
      {blogs.map((blog) => (
        <Link className="blog-row" key={blog.id} href={`/blogs/${blog.slug}`}>
          <span className="blog-date">{formatDate(blog.publishedAt)}</span>
          <strong>{blog.title}</strong>
          <span className="blog-meta">
            {blog.tags[0] ?? (blog.isTech ? "tech" : "notes")} / {blog.readingTimeMinutes} min read
          </span>
          <span className="card-arrow" aria-hidden="true">
            -&gt;
          </span>
        </Link>
      ))}
    </div>
  );
}

export function BlogDetail({ blog }: { blog: Blog }) {
  const coverSrc = normalizeImageUrl(blog.coverImageUrl);

  return (
    <article className="article-output">
      <div className="detail-kicker">
        <span>{blog.tags.join(" / ") || (blog.isTech ? "TECH" : "NOTES")}</span>
        <span>
          {formatDate(blog.publishedAt)} / {blog.readingTimeMinutes} MIN
        </span>
      </div>
      <h2>{blog.title}</h2>
      <p className="detail-lede">{blog.excerpt}</p>
      {coverSrc && (
        <figure className="article-cover">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={coverSrc} alt={`${blog.title} cover`} />
        </figure>
      )}
      <div className="article-body">
        <MarkdownContent content={blog.content} />
      </div>
      <div className="article-footer">
        <span>Thanks for reading.</span>
        <CopyLinkButton />
      </div>
    </article>
  );
}

export function ResumeOutput({
  about,
  skills,
  experience,
  projects,
}: {
  about: About | null;
  skills: Skill[];
  experience: Experience[];
  projects: Project[];
}) {
  return (
    <div className="resume-output">
      <div className="resume-heading">
        <span>{about?.handle ?? "PORTFOLIO"} / OVERVIEW</span>
        <span>SCREENING VIEW</span>
      </div>
      <h2>{about?.headline ?? "Full-stack developer building useful software."}</h2>
      <div className="resume-columns">
        <div>
          <SectionLabel>core skills</SectionLabel>
          <p>
            {skills.slice(0, 4).map((skill) => (
              <span key={skill.id}>
                {skill.name}
                <br />
              </span>
            ))}
          </p>
        </div>
        <div>
          <SectionLabel>currently</SectionLabel>
          <p>
            {about?.currentlyWorkingOn ?? "Building useful software."}
            <br />
            {about?.location}
            <br />
            <span className="online-dot" /> {about?.availability.label}
          </p>
        </div>
        <div>
          <SectionLabel>contact</SectionLabel>
          <p>
            {about && (
              <>
                <a href={`mailto:${about.email}`}>{about.email}</a>
                <br />
                {about.socialLinks.map((link) => (
                  <a href={safeHref(link.url)} key={link.label} target="_blank" rel="noreferrer">
                    {link.label}
                    <br />
                  </a>
                ))}
              </>
            )}
          </p>
        </div>
      </div>
      <SectionLabel>experience</SectionLabel>
      <ExperienceOutput entries={experience} />
      <SectionLabel>selected projects</SectionLabel>
      <div className="resume-projects">
        {projects.map((project) => (
          <Link href={`/projects/${project.slug}`} key={project.id}>
            <strong>{project.title}</strong>
            <span>{project.summary}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <p className="empty-state">{message}</p>;
}

function formatPeriod(start: string, end: string | null) {
  return `${formatMonth(start)} - ${end ? formatMonth(end) : "NOW"}`;
}

function formatMonth(value: string) {
  const [year, month] = value.split("-");
  const date = new Date(Number(year), Number(month) - 1);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" }).toUpperCase();
}

function formatDate(value: unknown) {
  if (!value) return "DRAFT";
  const date =
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
      ? value.toDate()
      : new Date(String(value));
  if (Number.isNaN(date.getTime())) return "DATE UNKNOWN";
  return date
    .toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    .toUpperCase();
}

function linkLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "open link";
  }
}
