import React from "react";
import {
  SiAmazonaws, SiApacheairflow, SiApachespark, SiDatabricks, SiDocker, SiFastapi,
  SiFirebase, SiGithubactions, SiGooglebigquery, SiGooglecloud, SiGraphql,
  SiKeras, SiKubernetes, SiMlflow, SiPython, SiPytorch, SiReact, SiScikitlearn,
  SiSnowflake, SiTensorflow, SiTypescript,
} from "react-icons/si";
import Glass from "../ui/Glass";
import { ReactComponent as Avatar } from "../Assets/avatar.svg";
import { about, clusters } from "../content";
import "./about.css";

/** Terms that are tools rather than topics. null: no logo in the icon set. */
const tools = {
  python: SiPython, pytorch: SiPytorch, tensorflow: SiTensorflow, keras: SiKeras,
  "scikit-learn": SiScikitlearn, react: SiReact, typescript: SiTypescript,
  fastapi: SiFastapi, graphql: SiGraphql, firestore: SiFirebase, pyspark: SiApachespark,
  airflow: SiApacheairflow, bigquery: SiGooglebigquery, databricks: SiDatabricks,
  snowflake: SiSnowflake, docker: SiDocker, kubernetes: SiKubernetes, aws: SiAmazonaws,
  gcp: SiGooglecloud, mlflow: SiMlflow, "github-actions": SiGithubactions,
  gpt: null, bedrock: null, litellm: null, "claude-code": null, langchain: null, langgraph: null, xgboost: null, "cloud-functions": null,
  sql: null,
};
const toolGroups = clusters.map((cluster) => ({ ...cluster, terms: cluster.terms.filter(({ id }) => id in tools) }));

export default function About() {
  const [opening, ...rest] = about.paragraphs;
  return (
    <>
      <section className="wrap page-top about-top">
        <h1 className="about-title">{about.title}</h1>
        <div className="about-story">
          <p className="about-opening">{opening}</p>
          {rest.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </section>

      <section className="wrap about-tools-section" aria-labelledby="about-tools">
        <div className="about-tools-head">
          <h2 id="about-tools">Tools I reach for</h2>
          <Avatar className="about-avatar" aria-hidden="true" focusable="false" />
        </div>
        <Glass className="about-tools">
          <dl>
            {toolGroups.map(({ id, name, terms }) => (
              <div className="about-row" key={id}>
                <dt>{name}</dt>
                {terms.map((term) => {
                  const Icon = tools[term.id];
                  return <dd key={term.id}>{Icon && <Icon aria-hidden="true" />}{term.label}</dd>;
                })}
              </div>
            ))}
          </dl>
        </Glass>
      </section>

      <section className="wrap section about-end">
        <figure className="about-quote">
          <blockquote><p>{about.quote.text}</p></blockquote>
          <figcaption>{about.quote.by}</figcaption>
        </figure>
        <div className="about-facts">
          <div>
            <h2>Education</h2>
            {about.education.map(({ degree, school, date }) => (
              <p key={degree}><strong>{degree}</strong><br />{school}<br /><span className="muted">{date}</span></p>
            ))}
          </div>
          <div>
            <h2>Off hours</h2>
            <ul>{about.offHours.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        </div>
      </section>
    </>
  );
}
