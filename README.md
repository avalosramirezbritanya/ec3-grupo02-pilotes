# Diseño de Pilotes – EC3

Curso de Cimentaciones · Evaluación Continua 3 · **Grupo 2** · Versión 1.0 (noviembre de 2026)

> **Prototipo académico.** Herramienta de apoyo didáctico para el diseño de cimentaciones con pilotes. No reemplaza el estudio de mecánica de suelos ni la revisión de un ingeniero geotecnista. El caso de demostración es académico y sintético.

La aplicación recibe los datos del proyecto y del subsuelo, calcula la capacidad axial del pilote (punta y fuste), diseña el grupo de pilotes, estima los asentamientos y la transferencia de carga, interpreta una prueba de carga, compara dos alternativas y un escenario de variación, y genera un reporte técnico imprimible.

---

## Requisitos

- Un navegador actual: Google Chrome, Microsoft Edge o Mozilla Firefox.
- **No requiere** instalación, internet, cuentas, claves ni servicios externos.

## Instalación

1. Descomprima `EC3_Grupo_02_App.zip` en cualquier carpeta.
2. No hay más pasos.

## Ejecución

- **En línea:** abra el enlace público de GitHub Pages (se indica en la carpeta de entrega).
- **Local:** doble clic en `index.html`.

## Instalar como aplicación (recomendado)

La app es instalable (PWA): queda con ícono propio, se abre en su propia ventana sin barra del navegador y funciona sin internet.

1. Abra el **enlace público** en Chrome o Edge.
2. Pulse el botón **«⬇ Instalar app»** de la cabecera, o el ícono de instalación que aparece a la derecha de la barra de direcciones (en Edge: menú ··· → Aplicaciones → Instalar este sitio como aplicación).
3. Confirme **Instalar**. La app aparece en el escritorio y en el menú Inicio como «Diseño de Pilotes – EC3».

La instalación necesita el enlace (https); con doble clic en `index.html` la app funciona igual, pero se abre como página del navegador. Al publicar una versión nueva, cambie `VERSION` en `sw.js` para que los equipos donde ya está instalada descarguen la actualización.

## Ejemplo de uso

1. Al abrir, la app carga y calcula el **caso de ejemplo** (MT-v3 §13). También puede pulsar **Cargar caso de ejemplo**.
2. Recorra las pestañas:

| Pestaña | Contenido |
|---|---|
| 1. Proyecto | Cargas (PD, PL, Mx, My), condición de carga, FS del grupo, asentamiento tolerable, convención de signos |
| 2. Suelo | Tabla de estratos, nivel freático, perfil dibujado, diagrama de σ′v y u, correlaciones SPT |
| 3. Pilote | Alternativas A y B: tipo, D, L (punta), f′c, FS, Cp, ξ, grupo; criterios de selección y justificación |
| 4. Capacidad | Qp paso a paso, Qs por tramos, Qu, Qperm, contraste con Vesic y SPT, método λ, capacidad estructural |
| 5. Grupo | Diseño automático o manual, planta con la carga de cada pilote, eficiencia, verificaciones, falla en bloque |
| 6. Asentamientos | Vesic con Cp y elástico, grupo, Meyerhof SPT, consolidación, transferencia de carga Q(z), fenómenos no evaluados |
| 7. Prueba de carga | Curva Q–s (sintética o propia), Davisson, Chin-Kondner, comparación con Qu |
| 8. Comparación y solución | Alternativa A frente a B, recomendación, esquema final (elevación y planta), escenario de variación |
| 9. Reporte | Reporte técnico: **Imprimir / Guardar PDF** |

3. Resultados esperados del caso de ejemplo: **alternativa B**, 6 pilotes prefabricados hincados (2×3) de D = 0.45 m y L = 18 m, separación 1.80 m; Qu = 1 624 kN, Qperm = 541 kN, Qmáx = 428 kN, Qg,perm = 2 657 kN, sg = 9.6 mm ≤ 25 mm. La alternativa A (perforada) no cumple el asentamiento (35.5 mm).
4. Escenario de ejemplo (pestaña 8): variable «Nivel freático», valor 0 → la configuración 2×3 deja de cumplir (Qg,perm = 2 279 kN < 2 500 kN) y el diseño automático propone 3×3.
5. Datos inválidos de ejemplo: D = 1.20 m (pilar), Es = 30 (unidades en MPa), L = 40 m (bajo la exploración). La app muestra el error junto al campo y no calcula.

## Verificación

Abra `pruebas/pruebas.html`. Debe mostrar **«Todas las pruebas pasaron»** (59 pruebas). Compara el motor de la app con:
- el cálculo manual del Marco teórico v3 (§13), y
- el Excel independiente `Excel_Programable_Pilotes_EC3_Grupo02.xlsx` (casos con punta en arcilla, en roca y métodos λ y β).

## Estructura del código

```
EC3_Grupo_02_App/
├── index.html              Página principal
├── manifest.webmanifest    Datos de la app instalable (nombre, ícono, colores)
├── sw.js                   Copia local para uso sin internet (no envía datos)
├── iconos/                 Íconos de la app
├── README.md
├── css/estilos.css         Diseño (paleta tierra, modo oscuro, impresión)
├── js/
│   ├── tablas.js           Tablas del curso y de la norma
│   ├── suelo.js            Perfil, nivel freático, σ′v(z), L′, correlaciones SPT
│   ├── capacidad.js        Punta (Meyerhof, Vesic, SPT, Goodman) y fuste (K, α, β, λ)
│   ├── grupo.js            Cabezal, eficiencia, reparto, falla en bloque, diseño automático
│   ├── asentamiento.js     Vesic (Cp y elástico), grupo, Meyerhof, consolidación
│   ├── transferencia.js    Carga axial Q(z)
│   ├── prueba_carga.js     Davisson y Chin-Kondner
│   ├── validacion.js       Rangos, unidades, incompatibilidades y mensajes
│   ├── graficos.js         Perfil, diagramas, planta, elevación y curvas (SVG)
│   ├── reporte.js          Reporte técnico imprimible
│   ├── caso_ejemplo.js     Caso sintético del MT-v3
│   └── app.js              Interfaz: pestañas, formularios y presentación
└── pruebas/pruebas.html    Verificación automática
```

El motor de cálculo (`suelo.js` a `prueba_carga.js`) no depende de la interfaz: cada función recibe datos, devuelve todos los valores intermedios y cita su ecuación y su fuente en un comentario.

## Método y fuentes

- Capacidad por punta: Meyerhof (1976) con el límite ql en arena; 9·cu·Ap en arcilla; Goodman (1980) en roca. Contraste con Vesic (1977) y correlaciones SPT (Meyerhof 1976, Briaud et al. 1985).
- Fricción: K·σ′v·tan(0.8φ′) en arena con L′ = 15·D; α (Tabla 11.10) o β en arcilla; λ como referencia.
- Grupo: Converse-Labarre; separación de la E.050, Tabla 9; reparto lineal con momentos; falla en bloque con Skempton.
- Asentamientos: Vesic (1977) con Cp (diseño) y forma elástica; grupo con Vesic (1969) y Meyerhof (1976); consolidación con zapata imaginaria a 2/3·L.
- Pruebas de carga: Davisson (1972) y Chin-Kondner.
- Referencias: Sesión 12 del curso (UCSUR, CIV 704); Das, *Principios de Ingeniería de Cimentaciones*, cap. 2 y 11; Norma E.050 (RM 406-2018-VIVIENDA); Marco teórico v3 del Grupo 2.

## Supuestos y limitaciones

- Carga axial de compresión en condición estática de servicio. No evalúa carga lateral, sismo, tracción ni fricción negativa.
- Pilotes verticales de concreto, sección circular constante; estratos horizontales con parámetros uniformes.
- Fricción en arena limitada a L′ = 15·D desde la superficie.
- Reparto de la carga de trabajo entre punta y fuste proporcional a Qp y Qs.
- Cabezal rígido apoyado en la superficie; peso del cabezal sin descontar subpresión.
- Capacidad estructural simplificada (0.25·f′c·Ag); el diseño estructural completo corresponde a la Norma E.060.
- Las correlaciones empíricas (SPT, Cp) tienen dispersión: los resultados deben confirmarse con pruebas de carga (E.050).

## Uso de inteligencia artificial

La app se desarrolló con apoyo de IA (Claude, de Anthropic) a partir del Marco teórico v3 del grupo. Las ecuaciones se verificaron contra el marco teórico y con el Excel independiente (ver `pruebas/pruebas.html`). El detalle de los prompts, las decisiones y las correcciones está en la bitácora de IA.

## Configuración y credenciales

No aplica: la app no usa servicios externos, claves API, tokens ni archivos de configuración. No guarda datos personales; solo recuerda en el navegador la preferencia de modo claro u oscuro.
