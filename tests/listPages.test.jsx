import { describeListPage } from "./helpers/listPage";
import Education from "../src/pages/Education";
import Experience from "../src/pages/Experience";
import Skills from "../src/pages/Skills";
import Projects from "../src/pages/Projects";

describeListPage({
  Page: Education,
  resource: "education",
  noun: "Education",
  addButton: "+ Add Eduction", // sic: the button text has a typo
  item: { _id: "e1", institution: "MIT", course: "CS", start_date: "2015-09-01", end_date: "2019-06-01" },
  shown: ["MIT", "CS", "2015-09-01 - 2019-06-01"],
  form: { Institution: "institution", Course: "course", "Start date": "start_date", "End date": "end_date" },
  editForm: { Institution: "MIT", Course: "CS", "Start date": "2015-09-01", "End date": "2019-06-01" },
  newValues: { Institution: "Harvard", Course: "Math", "Start date": "2020-01-01", "End date": "2021-01-01" },
});

describeListPage({
  Page: Experience,
  resource: "experience",
  noun: "Experience",
  addButton: "+ Add Experience",
  item: { _id: "x1", company: "Acme", designation: "Dev", start_date: "2020-01-01", end_date: "2022-01-01" },
  shown: ["Acme", "Dev", "2020-01-01 - 2022-01-01"],
  form: { Company: "company", Designation: "designation", "Start date": "start_date", "End date": "end_date" },
  editForm: { Company: "Acme", Designation: "Dev", "Start date": "2020-01-01", "End date": "2022-01-01" },
  newValues: { Company: "Globex", Designation: "Lead", "Start date": "2023-01-01", "End date": "2024-01-01" },
});

describeListPage({
  Page: Skills,
  resource: "skills",
  noun: "Skills",
  addButton: "+ Add Skills",
  item: { _id: "s1", title: "React", type: "frontend", description: "Hooks" },
  shown: ["React", "Hooks", "Type: frontend"],
  form: { Title: "title", Type: "type", Description: "description" },
  editForm: { Title: "React", Type: "frontend", Description: "Hooks" },
  newValues: { Title: "Node", Type: "backend", Description: "Express" },
});

describeListPage({
  Page: Projects,
  resource: "projects",
  listPath: "/api/projects/all",
  noun: "Projects",
  addButton: "+ Add Projects",
  item: { _id: "p1", name: "Storefront", picture: "https://img/p.png", description: "Shop", live_link: "https://live", code_link: "https://code" },
  shown: ["Storefront", "Shop", "Live Link: https://live", "Code Link: https://code"],
  form: { Name: "name", Picture: "picture", "Live Link": "live_link", "Code Link": "code_link", Description: "description" },
  editForm: { Name: "Storefront", Picture: "https://img/p.png", "Live Link": "https://live", "Code Link": "https://code", Description: "Shop" },
  newValues: { Name: "Blogger", Picture: "https://img/q.png", "Live Link": "https://l2", "Code Link": "https://c2", Description: "Blog" },
});
