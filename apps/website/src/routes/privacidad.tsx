import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout, type LegalSection } from "@/components/ui/LegalLayout";

const sections: LegalSection[] = [
  {
    heading: "Identidad y domicilio del responsable",
    content: (
      <p>
        runluv® México (en adelante, "el Responsable"), con domicilio en México, es responsable del
        tratamiento, uso y protección de sus datos personales conforme a la{" "}
        <strong>
          Ley Federal de Protección de Datos Personales en Posesión de los Particulares
        </strong>{" "}
        (LFPDPPP), su Reglamento y demás disposiciones aplicables.
      </p>
    ),
  },
  {
    heading: "Datos personales que recabamos",
    content: (
      <>
        <p>Para las finalidades descritas en este aviso, podemos recabar los siguientes datos:</p>
        <ul>
          <li>
            Datos de identificación y contacto: nombre, correo electrónico, teléfono y ciudad.
          </li>
          <li>Datos de inscripción a eventos: categoría, talla y preferencias de competencia.</li>
          <li>Datos de afiliación de gimnasios o voluntariado, cuando aplique.</li>
          <li>
            Datos de acceso a su cuenta: correo electrónico o número telefónico, según el método que
            elija para identificarse. El número se utiliza para enviarle un código de acceso de un
            solo uso.
          </li>
          <li>
            Resultados deportivos: dorsal, tiempo, vueltas o distancia, categoría, grupo de edad y
            club, cuando participe en un evento.
          </li>
          <li>
            Resultados del cuestionario "Brújula runluv®", si decide realizarlo, junto con su correo
            electrónico cuando opte por recibirlos.
          </li>
        </ul>
        <p>
          No recabamos datos personales sensibles salvo que sean estrictamente necesarios y previo
          consentimiento expreso.
        </p>
      </>
    ),
  },
  {
    heading: "Finalidades del tratamiento",
    content: (
      <>
        <p>
          <strong>Finalidades primarias</strong> (necesarias para la relación): gestionar
          inscripciones a eventos, atender solicitudes de contacto, voluntariado y afiliación, y
          enviar información operativa relacionada.
        </p>
        <p>
          <strong>Finalidades secundarias</strong> (opcionales): envío de comunicaciones
          promocionales, encuestas y contenido sobre futuros eventos. Usted puede negarse a estas
          finalidades escribiéndonos a <a href="mailto:info@runluv.run">info@runluv.run</a>.
        </p>
      </>
    ),
  },
  {
    heading: "Publicación de resultados deportivos",
    content: (
      <>
        <p>
          Los resultados oficiales de cada competencia se publican en este sitio y son{" "}
          <strong>accesibles al público</strong>. Incluyen nombre del participante o del equipo,
          dorsal, categoría, grupo de edad, club y marca obtenida, así como la nacionalidad cuando
          usted la proporciona.
        </p>
        <p>
          Esta publicación es inherente a la naturaleza de una competencia deportiva y forma parte
          de las finalidades primarias del tratamiento. Si desea que su nombre no aparezca en los
          listados públicos, escríbanos a <a href="mailto:info@runluv.run">info@runluv.run</a> antes
          de la publicación de resultados del evento correspondiente.
        </p>
      </>
    ),
  },
  {
    heading: "Transferencia de datos",
    content: (
      <p>
        Sus datos pueden compartirse con proveedores que nos ayudan a operar los eventos (por
        ejemplo, plataformas de registro y pago) únicamente para cumplir las finalidades aquí
        descritas. No vendemos ni comercializamos sus datos personales.
      </p>
    ),
  },
  {
    heading: "Almacenamiento fuera de México",
    content: (
      <p>
        Nuestra infraestructura de bases de datos y autenticación se opera con proveedores de
        servicios en la nube cuyos servidores pueden encontrarse fuera del territorio nacional. Al
        proporcionarnos sus datos, usted reconoce que estos pueden ser almacenados y procesados en
        dichos servidores, siempre bajo medidas de seguridad y únicamente para las finalidades
        descritas en este aviso.
      </p>
    ),
  },
  {
    heading: "Derechos ARCO",
    content: (
      <p>
        Usted tiene derecho a <strong>Acceder, Rectificar, Cancelar u Oponerse</strong> al
        tratamiento de sus datos (derechos ARCO), así como a revocar su consentimiento. Para
        ejercerlos, envíe su solicitud a <a href="mailto:info@runluv.run">info@runluv.run</a>{" "}
        indicando su nombre y el derecho que desea ejercer. Atenderemos su solicitud en los plazos
        que marca la ley.
      </p>
    ),
  },
  {
    heading: "Uso de cookies",
    content: (
      <p>
        Este sitio utiliza cookies y tecnologías similares para mejorar su experiencia. Puede
        consultar el detalle en nuestra <a href="/cookies">Política de Cookies</a> y gestionarlas
        desde la configuración de su navegador.
      </p>
    ),
  },
  {
    heading: "Cambios al aviso de privacidad",
    content: (
      <p>
        Nos reservamos el derecho de actualizar este aviso. Cualquier modificación será publicada en
        esta misma página, indicando la fecha de la última actualización.
      </p>
    ),
  },
  {
    heading: "Contacto",
    content: (
      <p>
        Si tiene dudas sobre este aviso o el tratamiento de sus datos, contáctenos en{" "}
        <a href="mailto:info@runluv.run">info@runluv.run</a> o a través de nuestra{" "}
        <a href="/contacto">página de contacto</a>.
      </p>
    ),
  },
];

function PrivacidadPage() {
  return (
    <LegalLayout
      title="AVISO DE PRIVACIDAD"
      subtitle="Cómo recabamos, usamos y protegemos tus datos personales."
      lastUpdated="19 de junio de 2026"
      sections={sections}
    />
  );
}

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: "Aviso de Privacidad | runluv®" },
      {
        name: "description",
        content:
          "Cómo runluv® México recaba, usa y protege tus datos personales conforme a la LFPDPPP.",
      },
    ],
  }),
  component: PrivacidadPage,
});
