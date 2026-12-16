// Mostrador: cada cajón abre una ficha con el consejo de siempre.
const FICHAS = {
  carcoma: {
    titulo: "Una silla con carcoma",
    producto: "Líquido anticarcoma (insecticida para madera) y una jeringa para inyectarlo.",
    uso: "Se inyecta por los agujeritos y se pinta toda la madera sin barniz. Se deja secar varios días con la ventana abierta antes de tapar los orificios con cera o masilla.",
  },
  decapar: {
    titulo: "Quitar pintura vieja a un mueble",
    producto: "Decapante en gel, espátula, lana de acero y guantes de nitrilo.",
    uso: "Se extiende una capa gruesa, se espera a que la pintura se arrugue y se retira con la espátula siguiendo la veta. Los restos se quitan con lana de acero y la madera se limpia antes de darle acabado.",
  },
  brillo: {
    titulo: "Madera sin brillo ni color",
    producto: "Tintes para madera, nogalina, goma laca, aceite de linaza o cera de abeja, según el acabado que quieras.",
    uso: "Primero se iguala el color con el tinte y después se protege: la cera da un brillo suave, la goma laca uno más vivo. Tráenos una foto del mueble y elegimos juntos.",
  },
  cal: {
    titulo: "Cal en grifos y mampara",
    producto: "Antical o ácido de limpieza adecuado para cada superficie.",
    uso: "Se aplica, se deja actuar unos minutos y se aclara con agua abundante. El mármol y la piedra natural no admiten ácidos: pregúntanos antes si es tu caso.",
  },
  tenir: {
    titulo: "Teñir una prenda",
    producto: "Colorante textil del color que busques y fijador.",
    uso: "El resultado depende del tejido: el algodón y el lino toman bien el color, las fibras sintéticas apenas. Mira la etiqueta de la prenda y tráenos el dato.",
  },
  jabon: {
    titulo: "Hacer jabón en casa",
    producto: "Sosa cáustica, y si quieres, aceites esenciales y colorantes para jabón.",
    uso: "La sosa se manipula con gafas y guantes, y siempre se echa sobre el agua, nunca al revés. Te explicamos las proporciones según el aceite que vayas a usar.",
  },
  pinceles: {
    titulo: "Limpiar pinceles y brochas",
    producto: "Aguarrás o disolvente para pintura al aceite y esmaltes; agua y jabón basta para la pintura al agua.",
    uso: "Se aclaran en el disolvente hasta que salga limpio, luego con agua y jabón, y se guardan secos con las cerdas hacia arriba.",
  },
  otro: {
    titulo: "Algo que no está aquí",
    producto: "Probablemente lo tengamos: ácidos, bicarbonato, alcohol, colorantes, colas, ceras, productos de limpieza, perfumería y cosmética.",
    uso: "Pásate por la calle Olmos y cuéntanos qué te pasa. Si puedes, trae una foto o un trocito del material.",
  },
};

const AVISO = "Esto es una orientación general. En la tienda te decimos el producto exacto y la dosis para tu caso.";

document.addEventListener("DOMContentLoaded", () => {
  const botones = document.querySelectorAll(".cajon");
  const vacia = document.getElementById("ficha-vacia");
  const ficha = document.getElementById("ficha");

  botones.forEach((boton) => {
    boton.addEventListener("click", () => {
      const datos = FICHAS[boton.dataset.p];
      if (!datos) return;
      botones.forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      document.getElementById("ficha-titulo").textContent = datos.titulo;
      document.getElementById("ficha-producto").textContent = datos.producto;
      document.getElementById("ficha-uso").textContent = datos.uso;
      document.getElementById("ficha-aviso").textContent = AVISO;
      vacia.hidden = true;
      ficha.hidden = false;
      ficha.classList.remove("entra");
      void ficha.offsetWidth;
      ficha.classList.add("entra");
    });
  });
});
