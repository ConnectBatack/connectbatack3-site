import Link from "next/link";
import Image from "next/image";
import { covidebaContact } from "@/donnees/covideba";
import logoBatack from "../../public/images/logos/logo-batack.png";
import logoCovideba from "../../public/images/logos/logo-covideba.png";

function IconeContact({ type }) {
  const props = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  if (type === "tel") {
    return (
      <svg {...props}>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    );
  }
  if (type === "mail") {
    return (
      <svg {...props}>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export default function PiedDePage({ dict, lang, contact = covidebaContact }) {
  const legal = dict.legal.pages;
  const telHref = contact.telephone ? `tel:${contact.telephone.replace(/\s+/g, "")}` : "";
  const mailHref = contact.email ? `mailto:${contact.email}` : "";
  const aInfosContact = Boolean(contact.telephone || contact.email || contact.adressePostale);

  return (
    <footer className="pied">
      <div>
        <div className="pied-logos">
          <Image src={logoBatack} alt="Batack" height={56} />
          <Image src={logoCovideba} alt="COVIDEBA" height={64} />
        </div>
        <p>{dict.pied.texte}</p>

        {aInfosContact && (
          <ul className="pied-contact-liste">
            {contact.telephone && (
              <li>
                <span className="pied-contact-icone">
                  <IconeContact type="tel" />
                </span>
                <a href={telHref}>{contact.telephone}</a>
              </li>
            )}
            {contact.email && (
              <li>
                <span className="pied-contact-icone">
                  <IconeContact type="mail" />
                </span>
                <a href={mailHref}>{contact.email}</a>
              </li>
            )}
            {contact.adressePostale && (
              <li>
                <span className="pied-contact-icone">
                  <IconeContact type="adresse" />
                </span>
                <span>{contact.adressePostale}</span>
              </li>
            )}
          </ul>
        )}

        <small>{dict.pied.droits}</small>
      </div>
      <div>
        <strong>{dict.pied.projet}</strong>
        <ul>
          <li><Link href={`/${lang}/notre-histoire`}>{dict.nav.histoire}</Link></li>
          <li><Link href={`/${lang}/transparence`}>{dict.nav.transparence}</Link></li>
          <li><Link href={`/${lang}/qui-sommes-nous`}>{dict.nav.apropos}</Link></li>
          <li><Link href={`/${lang}/don`}>{dict.nav.don}</Link></li>
        </ul>
      </div>
      <div>
        <strong>{dict.pied.informations}</strong>
        <ul>
          {Object.entries(legal).map(([id, page]) => (
            <li key={id}><Link href={`/${lang}/informations/${id}`}>{page.titre}</Link></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
