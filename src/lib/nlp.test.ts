import { describe, expect, it } from "vitest";
import { parseDate } from "./nlp";

// Miércoles 18 de noviembre de 2026, 10:00 (hora local)
const NOW = new Date(2026, 10, 18, 10, 0, 0);
const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();

describe("parseDate", () => {
  it("día y hora en español", () => {
    const r = parseDate("comprar pan mañana 18:00", NOW)!;
    expect(r.title).toBe("comprar pan");
    expect(r.dueAt).toBe(at(2026, 11, 19));
    expect(r.remindAt).toBe(at(2026, 11, 19, 18));
  });

  it("día de la semana con «a las»", () => {
    const r = parseDate("llamar a Ana el lunes a las 9", NOW)!;
    expect(r.title).toBe("llamar a Ana");
    expect(r.remindAt).toBe(at(2026, 11, 23, 9));
  });

  it("solo fecha: sin aviso", () => {
    const r = parseDate("pagar la luz 25/12", NOW)!;
    expect(r.title).toBe("pagar la luz");
    expect(r.dueAt).toBe(at(2026, 12, 25));
    expect(r.remindAt).toBeNull();
  });

  it("fecha con nombre de mes y hora", () => {
    const r = parseDate("dentista el 25 de diciembre a las 10:30", NOW)!;
    expect(r.title).toBe("dentista");
    expect(r.remindAt).toBe(at(2026, 12, 25, 10, 30));
  });

  it("fecha pasada sin año → el año que viene", () => {
    expect(parseDate("renovar dni 3/2", NOW)!.dueAt).toBe(at(2027, 2, 3));
  });

  it("plazo relativo", () => {
    const r = parseDate("reunión en 2 horas", NOW)!;
    expect(r.title).toBe("reunión");
    expect(r.remindAt).toBe(at(2026, 11, 18, 12));
  });

  it("hora ya pasada hoy → mañana", () => {
    expect(parseDate("revisar correo a las 9:00", NOW)!.remindAt).toBe(at(2026, 11, 19, 9));
  });

  it("«a las 3» sin am/pm es por la tarde", () => {
    expect(parseDate("café a las 3", NOW)!.remindAt).toBe(at(2026, 11, 18, 15));
  });

  it("momentos del día", () => {
    expect(parseDate("cena esta noche", NOW)!.remindAt).toBe(at(2026, 11, 18, 21));
    // «por la mañana» es una hora, no el día de mañana
    expect(parseDate("estudiar por la mañana", NOW)!.remindAt).toBe(at(2026, 11, 19, 9));
    expect(parseDate("estudiar mañana por la mañana", NOW)!.remindAt).toBe(at(2026, 11, 19, 9));
  });

  it("la hora escrita manda sobre el momento del día", () => {
    const r = parseDate("reunión a las 11 de la mañana", NOW)!;
    expect(r.title).toBe("reunión");
    expect(r.remindAt).toBe(at(2026, 11, 18, 11));
    const t = parseDate("gimnasio mañana a las 6 de la mañana", NOW)!;
    expect(t.title).toBe("gimnasio");
    expect(t.remindAt).toBe(at(2026, 11, 19, 6));
    const n = parseDate("cena esta noche a las 9", NOW)!;
    expect(n.title).toBe("cena");
    expect(n.remindAt).toBe(at(2026, 11, 18, 21));
    expect(parseDate("cine a las 8 de la noche", NOW)!).toMatchObject({ title: "cine", remindAt: at(2026, 11, 18, 20) });
    expect(parseDate("médico el lunes a las 4:30 de la tarde", NOW)!).toMatchObject({
      title: "médico", remindAt: at(2026, 11, 23, 16, 30),
    });
    expect(parseDate("el turno de la noche del hospital", NOW)).toBeNull();
  });

  it("no recorta letras del título al detectar dos fragmentos juntos", () => {
    expect(parseDate("leer 5 may 10 poemas", NOW)!.title).toBe("leer 10 poemas");
    expect(parseDate("pagar el 5 dic 10:30 luz", NOW)!).toMatchObject({ title: "pagar luz", remindAt: at(2026, 12, 5, 10, 30) });
    expect(parseDate("llamar a Pepe por la mañana, comprar pan", NOW)!.title).toBe("llamar a Pepe, comprar pan");
  });

  it("pasado mañana", () => {
    const r = parseDate("enviar informe pasado mañana", NOW)!;
    expect(r.title).toBe("enviar informe");
    expect(r.dueAt).toBe(at(2026, 11, 20));
  });

  it("inglés", () => {
    const r = parseDate("Call John tomorrow at 3pm", NOW)!;
    expect(r.title).toBe("Call John");
    expect(r.remindAt).toBe(at(2026, 11, 19, 15));
    expect(parseDate("Gym next friday 7am", NOW)!.remindAt).toBe(at(2026, 11, 20, 7));
    expect(parseDate("Report in 30 minutes", NOW)!.remindAt).toBe(at(2026, 11, 18, 10, 30));
    expect(parseDate("Party dec 31", NOW)!.dueAt).toBe(at(2026, 12, 31));
  });

  it("no inventa fechas", () => {
    expect(parseDate("comprar 2 kilos de manzanas", NOW)).toBeNull();
    expect(parseDate("leer el capítulo 25", NOW)).toBeNull();
    expect(parseDate("subir el 50% del presupuesto", NOW)).toBeNull();
    expect(parseDate("Mañana", NOW)!.title).toBe("");
  });

  it("devuelve los fragmentos detectados", () => {
    expect(parseDate("comprar pan mañana 18:00", NOW)!.matches).toEqual(["mañana", "18:00"]);
  });
});
