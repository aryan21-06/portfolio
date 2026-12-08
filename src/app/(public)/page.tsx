import { HomeDashboard } from "@/src/components/portfolio/Content";
import {
  getAbout,
  getBlogs,
  getExperience,
  getProjects,
  getSkills,
} from "@/src/lib/data";

export const revalidate = 3600;

export default async function HomePage() {
  const [about, projects, blogs, experience, skills] = await Promise.all([
    getAbout(),
    getProjects(),
    getBlogs(),
    getExperience(),
    getSkills(),
  ]);

  return (
    <HomeDashboard
      about={about}
      projects={projects}
      blogs={blogs}
      experienceCount={experience.length}
      skillsCount={skills.length}
    />
  );
}
