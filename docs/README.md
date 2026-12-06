# Noyola · Perspectiva financiera

Dashboard de los registros personales de Emilio Damián Noyola Gómez para Finanzas Empresariales, grupo 3CM2. Periodo: septiembre a noviembre de 2026.

**Sitio:** https://EmilioNoyola.github.io/Finanzas_Empresariales_3CM2_NGED/

## Contenido

- Vista general con siete gráficas interactivas: evolución acumulada/diaria, comparación mensual, categorías con barras apiladas, fuentes de ingreso en anillo, cascada del ingreso al resultado, promedio/total por día de la semana y calendario de intensidad. Los filtros actualizan la selección y cada gráfica permite consultar sus movimientos o registros originales.
- Explorador de 434 movimientos con búsqueda, filtros, ordenamiento, paginación y exportación CSV.
- Análisis trimestral con diagnóstico, margen del periodo, ingresos fijos/variables observados, gastos fijos/variables registrados, comparación mensual, evolución de categorías (total o promedio diario), concentración del gasto, fuentes de ingreso e intensidad diaria. Las gráficas permiten consultar los movimientos y el análisis puede imprimirse.
- Conciliación de los tres resúmenes contra los conceptos diarios.
- Mis registros: 91 transcripciones diarias y tres resúmenes comparados con el detalle. La web no contiene fotografías ni enlaces para descargarlas.

## Datos y criterio

`data/ledger.json` contiene importes en centavos enteros, conceptos, subtotales originales, notas y metadatos de procedencia. `data/transcription.json` conserva la transcripción por día con importes en pesos. Se retiraron las 94 fotografías del directorio publicado, a petición del titular.

Se conserva la clasificación fijo/variable de las hojas. Las categorías temáticas son interpretaciones de las descripciones; los conceptos insuficientes se identifican como tales. Los totales del dashboard se calculan desde los conceptos. No se dispone de saldo inicial, por lo que el resultado no equivale a saldo bancario ni a utilidad empresarial.

En el análisis, «ingreso fijo observado» agrupa la nómina: seis depósitos de $4,791.00, dos cada mes. «Ingreso variable observado» agrupa las demás entradas de importe cambiante. Es un criterio analítico de recurrencia observada, no una reclasificación del registro ni una garantía de ingreso futuro. Nueve gastos sin clasificación o detalle, y otros conceptos ambiguos, siguen pendientes de confirmación; las categorías y la naturaleza de esas entradas no se han inventado.

Importes confirmados por el titular: camión del 5 de noviembre $24.00; el 7 de noviembre, croquetas $1,897.50, regalo Sofía $790.48, regalo Gustavo $959.00 y báscula $160.06; Mercado Pago del 13 de noviembre $1.61. Los cuatro gastos del 7 de noviembre suman $3,807.04 y coinciden con el total escrito. La conciliación explica las diferencias de septiembre y octubre, y la coincidencia del resumen de noviembre con el detalle, sin alterar los resúmenes originales.

| Mes | Ingresos | Gastos | Resultado |
| --- | ---: | ---: | ---: |
| Septiembre | $11,399.67 | $8,788.54 | $2,611.13 |
| Octubre | $11,732.53 | $12,755.96 | -$1,023.43 |
| Noviembre | $12,168.67 | $11,345.04 | $823.63 |
| Total | $35,300.87 | $32,889.54 | $2,411.33 |

## Desarrollo y publicación

Sitio estático sin compilación ni dependencias de ejecución: HTML, CSS y JavaScript moderno con módulos ES, SVG, fuentes locales y controles nativos accesibles. La exportación se genera en el navegador. No usa servicios analíticos, cuentas de usuario ni almacenamiento externo.

Desde la raíz del repositorio:

```sh
python -m http.server 8765 --directory docs
node --check docs/app.js
node verify-dashboard.mjs
node verify-charts.mjs
node verify-analysis.mjs
```

GitHub Pages debe publicar desde la rama `main`, carpeta `/docs`. Todos los enlaces a datos y fuentes tipográficas son relativos para funcionar en la URL del proyecto.

Las fuentes Instrument Sans y Newsreader se distribuyen bajo SIL Open Font License; las licencias se incluyen en `assets/fonts/`. El control de ocultar importes solo modifica la presentación; los datos del sitio siguen siendo públicos y el CSV contiene los importes originales.
