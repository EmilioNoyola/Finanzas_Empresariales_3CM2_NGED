# Noyola · Perspectiva financiera

Dashboard de los registros personales de Emilio Damián Noyola Gómez para Finanzas Empresariales, grupo 3CM2. Periodo: septiembre a noviembre de 2026.

**Sitio:** https://EmilioNoyola.github.io/Finanzas_Empresariales_3CM2_NGED/

## Contenido

- Vista general con siete gráficas interactivas: evolución acumulada/diaria, comparación mensual, categorías con barras apiladas, fuentes de ingreso en anillo, cascada del ingreso al resultado, promedio/total por día de la semana y calendario de intensidad. Los filtros actualizan la selección y cada gráfica permite consultar sus movimientos o registros originales.
- Explorador de 431 movimientos con búsqueda, filtros, ordenamiento, paginación y exportación CSV.
- Análisis trimestral con diagnóstico, margen del periodo, ingresos fijos/variables observados, gastos fijos/variables registrados, comparación mensual, evolución de categorías (total o promedio diario), concentración del gasto, fuentes de ingreso e intensidad diaria. Las gráficas permiten consultar los movimientos y el análisis puede imprimirse.
- Navegación: Vista general, Análisis, Movimientos y Mis registros.
- Mis registros: 91 días y tres resúmenes mensuales con los importes originales. La web no contiene fotografías ni enlaces para descargarlas.

## Datos y criterio

`data/ledger.json` contiene importes en centavos enteros, conceptos, subtotales originales, notas y metadatos de procedencia. `data/transcription.json` conserva la transcripción por día con importes en pesos. Se retiraron las 94 fotografías del directorio publicado, a petición del titular.

Se conserva la clasificación fijo/variable de las hojas. Las categorías temáticas son interpretaciones de las descripciones; los conceptos insuficientes se identifican como tales. Los ingresos y gastos se calculan desde los movimientos activos. El resultado de cierre incorpora un ajuste separado en septiembre. No se dispone de saldo inicial, por lo que el resultado no equivale a saldo bancario ni a utilidad empresarial.

En el análisis, «ingreso fijo observado» agrupa la nómina: seis depósitos de $4,791.00, dos cada mes. «Ingreso variable observado» agrupa las demás entradas de importe cambiante. Es un criterio analítico de recurrencia observada, no una reclasificación del registro ni una garantía de ingreso futuro. Nueve gastos sin clasificación o detalle, y otros conceptos ambiguos, siguen pendientes de confirmación; las categorías y la naturaleza de esas entradas no se han inventado.

Importes confirmados por el titular: camión del 5 de noviembre $24.00; el 7 de noviembre, croquetas $1,897.50, regalo Sofía $790.48, regalo Gustavo $959.00 y báscula $160.06; Mercado Pago del 13 de noviembre $1.61. Los cuatro gastos del 7 de noviembre suman $3,807.04 y coinciden con el total escrito.

Cambios solicitados el 7 de diciembre de 2026 para coincidir con los resúmenes originales:

- Se excluyeron los pasajes de camión ($24.00) y metro ($5.00) del 12 de septiembre: $29.00 en total.
- Se excluyeron fresas ($91.45) y Fortnite ($55.20) del 26 de septiembre: $146.65 en total.
- Se agregó un ajuste de ingreso de $0.02 el 23 de octubre. Mercado Pago conserva su lectura de $0.25; el ingreso diario llega a $10.27 y el mensual a $11,732.55.
- Septiembre conserva ingresos de $11,399.67 y gastos de $8,612.89. Su diferencia aritmética es $2,786.78. Un ajuste de cierre de **−$136.48**, fechado al final del mes, lleva el resultado a los **$2,650.30** escritos. Este ajuste no se clasifica como gasto ni modifica las categorías; aparece separado en el resumen, la cascada, el detalle del resultado y el CSV completo.

La transcripción de origen se conserva como referencia. Los movimientos activos, los días y los cálculos del sitio utilizan estos cambios. El CSV desde Movimientos exporta solo los movimientos filtrados; desde las demás vistas también incluye el ajuste de cierre del periodo.

| Mes | Ingresos | Gastos | Resultado |
| --- | ---: | ---: | ---: |
| Septiembre | $11,399.67 | $8,612.89 | $2,650.30 |
| Octubre | $11,732.55 | $12,755.96 | -$1,023.41 |
| Noviembre | $12,168.67 | $11,345.04 | $823.63 |
| Total | $35,300.89 | $32,713.89 | $2,450.52 |

El resultado incluye el ajuste de cierre; antes de él, la diferencia trimestral entre ingresos y gastos es $2,587.00.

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
