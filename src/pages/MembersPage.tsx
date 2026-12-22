import aioMagtubaImage from '../assets/aio-magtuba.png';
import jameelahNoolImage from '../assets/jameelah-nool.png';
import jamesClaudePlazaImage from '../assets/james-claude-plaza.png';
import lovelyPadaoangImage from '../assets/lovely-padaoang.png';

const TEAM_MEMBERS = [
  {
    name: 'NOOL, JAMEELAH ZARRINA',
    role: 'UI/UX Designer · Frontend Developer',
    image: jameelahNoolImage,
  },
  {
    name: 'PLAZA, JAMES CLAUDE',
    role: 'Algorithm Engineer · Stack & Queue',
    image: jamesClaudePlazaImage,
  },
  {
    name: 'MAGTUBA, AIO',
    role: 'Algorithm Engineer · Trees & Hanoi',
    image: aioMagtubaImage,
  },
  {
    name: 'PADAOANG, LOVELY',
    role: 'Frontend-Backend Integration · QA',
    image: lovelyPadaoangImage,
  },
];

export default function MembersPage() {
  return (
    <main className="dsa-page">
      <header className="dsa-page-heading">
        <h1>Project Team Members</h1>
        <p>Meet the team behind the design, algorithms, and interactive visualizations.</p>
      </header>
      <section className="dsa-team-grid" aria-label="Project team">
        {TEAM_MEMBERS.map((member, index) => (
          <article className="dsa-team-card dsa-team-card-pup-id" key={member.name}>
            <div className="dsa-team-id-header">
              <strong className="dsa-team-id-label">
                MEMBER #{String(index + 1).padStart(2, '0')}
              </strong>
            </div>
            <div className="dsa-team-photo-wrap is-cool">
              <img className="dsa-team-photo" src={member.image} alt={member.name} />
            </div>
            <h2>{member.name}</h2>
            <p>{member.role}</p>
            <div className="dsa-team-id-footer" aria-hidden="true" />
          </article>
        ))}
      </section>
    </main>
  );
}
