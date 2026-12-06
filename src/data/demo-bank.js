// Banco de ejemplo (contenido original). Sustitúyelo con "Importar banco" usando un .json con el mismo formato.
export const DEMO_BANK = [
  {
    id: 'prog',
    name: 'Fundamentos de programación',
    questions: [
      {
        id: 'prog_1',
        unit: 'Unidad 1',
        category: 'Conceptos',
        stem: '¿Qué es un algoritmo?',
        options: [
          'Un lenguaje de programación de alto nivel',
          'Una secuencia finita y ordenada de pasos que resuelve un problema',
          'Un componente físico del procesador',
          'Un tipo de base de datos'
        ],
        correct: 1,
        explanation:
          'Un algoritmo es una secuencia finita, ordenada y no ambigua de pasos. Es independiente del lenguaje en que se programe.'
      },
      {
        id: 'prog_2',
        unit: 'Unidad 1',
        category: 'Conceptos',
        stem: '¿Qué diferencia principal hay entre un compilador y un intérprete?',
        options: [
          'El compilador traduce todo el programa antes de ejecutarlo; el intérprete traduce y ejecuta instrucción a instrucción',
          'El intérprete solo funciona con lenguajes visuales',
          'El compilador ejecuta el código en el navegador',
          'No hay diferencia: son sinónimos'
        ],
        correct: 0,
        explanation:
          'El compilador genera un ejecutable a partir de todo el código fuente; el intérprete lo va traduciendo y ejecutando sobre la marcha.'
      },
      {
        id: 'prog_3',
        unit: 'Unidad 1',
        category: 'Tipos de datos',
        stem: '¿Qué tipo de dato es el más adecuado para guardar si un usuario ha aceptado las condiciones?',
        options: ['Entero', 'Cadena de texto', 'Booleano', 'Decimal'],
        correct: 2,
        explanation: 'Un booleano solo admite dos valores (verdadero o falso), justo lo que representa aceptar o no.'
      },
      {
        id: 'prog_4',
        unit: 'Unidad 1',
        category: 'Tipos de datos',
        stem: 'En JavaScript, ¿qué devuelve la expresión 0.1 + 0.2 === 0.3?',
        options: ['true', 'false', 'Lanza un error', 'undefined'],
        correct: 1,
        explanation:
          'Los decimales en coma flotante (IEEE 754) no representan 0,1 y 0,2 de forma exacta: la suma da 0.30000000000000004.'
      },
      {
        id: 'prog_5',
        unit: 'Unidad 2',
        category: 'Estructuras de control',
        stem: '¿Qué estructura usarías para repetir un bloque mientras se cumpla una condición, sin saber cuántas veces?',
        options: ['if / else', 'switch', 'while', 'return'],
        correct: 2,
        explanation:
          'Un bucle while repite mientras la condición sea verdadera; for se usa más cuando se conoce el número de iteraciones.'
      },
      {
        id: 'prog_6',
        unit: 'Unidad 2',
        category: 'Estructuras de control',
        stem: '¿Qué ocurre si la condición de un bucle while nunca llega a ser falsa?',
        options: [
          'El programa termina con éxito',
          'Se produce un bucle infinito',
          'El bucle se ejecuta una sola vez',
          'El compilador lo convierte en un if'
        ],
        correct: 1,
        explanation: 'Si nada dentro del bucle cambia la condición, se repetirá indefinidamente (bucle infinito).'
      },
      {
        id: 'prog_7',
        unit: 'Unidad 2',
        category: 'Funciones',
        stem: '¿Qué ventaja principal aporta dividir un programa en funciones?',
        options: [
          'Hace que el programa ocupe más memoria',
          'Permite reutilizar código y hacerlo más legible y fácil de probar',
          'Elimina la necesidad de variables',
          'Evita tener que compilar'
        ],
        correct: 1,
        explanation:
          'Las funciones encapsulan una tarea: se reutilizan, se prueban por separado y hacen el código más fácil de leer.'
      },
      {
        id: 'prog_8',
        unit: 'Unidad 2',
        category: 'Funciones',
        stem: '¿Qué es una función recursiva?',
        options: [
          'Una función que se llama a sí misma',
          'Una función sin parámetros',
          'Una función que solo devuelve números',
          'Una función declarada dentro de un bucle'
        ],
        correct: 0,
        explanation: 'Una función recursiva se llama a sí misma y necesita un caso base para terminar.'
      },
      {
        id: 'prog_9',
        unit: 'Unidad 3',
        category: 'Estructuras de datos',
        stem: '¿Qué estructura sigue el principio LIFO (el último en entrar es el primero en salir)?',
        options: ['Cola', 'Pila', 'Árbol binario', 'Tabla hash'],
        correct: 1,
        explanation: 'La pila (stack) es LIFO, como una pila de platos; la cola (queue) es FIFO.'
      },
      {
        id: 'prog_10',
        unit: 'Unidad 3',
        category: 'Estructuras de datos',
        stem: '¿Cuál es el coste medio de buscar una clave en una tabla hash bien dimensionada?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correct: 0,
        explanation:
          'La función hash lleva directamente a la posición, así que la búsqueda media es de tiempo constante, O(1).'
      },
      {
        id: 'prog_11',
        unit: 'Unidad 3',
        category: 'Algoritmos',
        stem: '¿Qué requisito necesita la búsqueda binaria?',
        options: [
          'Que la lista esté ordenada',
          'Que la lista tenga un número par de elementos',
          'Que los elementos sean cadenas',
          'Ninguno'
        ],
        correct: 0,
        explanation:
          'La búsqueda binaria descarta la mitad en cada paso comparando con el elemento central, y para eso la lista debe estar ordenada.'
      },
      {
        id: 'prog_12',
        unit: 'Unidad 3',
        category: 'Algoritmos',
        stem: '¿Qué complejidad tiene en el peor caso el algoritmo de ordenación por burbuja?',
        options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'],
        correct: 2,
        explanation:
          'La burbuja compara pares adyacentes en pasadas sucesivas: en el peor caso hace del orden de n² comparaciones.'
      }
    ]
  },
  {
    id: 'web',
    name: 'Redes y desarrollo web',
    questions: [
      {
        id: 'web_1',
        unit: 'Unidad 1',
        category: 'Redes',
        stem: '¿Qué protocolo traduce nombres de dominio (como ejemplo.com) en direcciones IP?',
        options: ['HTTP', 'DNS', 'FTP', 'SMTP'],
        correct: 1,
        explanation: 'El DNS (Domain Name System) resuelve nombres de dominio en direcciones IP.'
      },
      {
        id: 'web_2',
        unit: 'Unidad 1',
        category: 'Redes',
        stem: '¿En qué capa del modelo OSI trabaja principalmente un router?',
        options: ['Física', 'Enlace de datos', 'Red', 'Aplicación'],
        correct: 2,
        explanation: 'El router encamina paquetes entre redes usando direcciones IP, propias de la capa 3 (red).'
      },
      {
        id: 'web_3',
        unit: 'Unidad 1',
        category: 'Redes',
        stem: '¿Qué diferencia a TCP de UDP?',
        options: [
          'TCP garantiza la entrega ordenada de los datos; UDP no',
          'UDP es más fiable que TCP',
          'TCP solo se usa para vídeo en directo',
          'UDP necesita establecer conexión antes de enviar'
        ],
        correct: 0,
        explanation:
          'TCP está orientado a conexión y garantiza orden y entrega; UDP es más ligero y se usa cuando la velocidad importa más que perder algún paquete.'
      },
      {
        id: 'web_4',
        unit: 'Unidad 1',
        category: 'HTTP',
        stem: '¿Qué significa un código de respuesta HTTP 404?',
        options: ['Error interno del servidor', 'Recurso no encontrado', 'Petición correcta', 'Redirección permanente'],
        correct: 1,
        explanation:
          'Los códigos 4xx son errores del cliente; el 404 indica que el recurso pedido no existe en el servidor.'
      },
      {
        id: 'web_5',
        unit: 'Unidad 2',
        category: 'HTML y CSS',
        stem: '¿Qué etiqueta HTML es la más adecuada para el contenido de navegación principal?',
        options: ['<div>', '<nav>', '<span>', '<section>'],
        correct: 1,
        explanation:
          '<nav> es la etiqueta semántica para la navegación principal; ayuda a la accesibilidad y a los lectores de pantalla.'
      },
      {
        id: 'web_6',
        unit: 'Unidad 2',
        category: 'HTML y CSS',
        stem: 'En CSS, ¿qué propiedad convierte un contenedor en una rejilla bidimensional?',
        options: ['display: flex', 'display: grid', 'position: absolute', 'float: left'],
        correct: 1,
        explanation: 'display: grid crea filas y columnas a la vez; flex organiza los elementos en una sola dirección.'
      },
      {
        id: 'web_7',
        unit: 'Unidad 2',
        category: 'HTML y CSS',
        stem: '¿Qué contraste mínimo recomienda la WCAG (Web Content Accessibility Guidelines) para texto normal, nivel AA?',
        options: ['2:1', '3:1', '4,5:1', '7:1'],
        correct: 2,
        explanation: 'El nivel AA pide 4,5:1 para texto normal y 3:1 para texto grande.'
      },
      {
        id: 'web_8',
        unit: 'Unidad 2',
        category: 'JavaScript',
        stem: '¿Qué hace localStorage en el navegador?',
        options: [
          'Guarda datos clave-valor en el navegador que persisten al cerrar la pestaña',
          'Envía datos al servidor de forma cifrada',
          'Guarda datos solo mientras la pestaña está abierta',
          'Almacena archivos en el disco del servidor'
        ],
        correct: 0,
        explanation:
          'localStorage guarda cadenas de texto clave-valor por origen y persisten entre sesiones; sessionStorage se borra al cerrar la pestaña.'
      },
      {
        id: 'web_9',
        unit: 'Unidad 3',
        category: 'Backend',
        stem: 'En una API REST, ¿qué método HTTP se usa normalmente para crear un recurso nuevo?',
        options: ['GET', 'POST', 'DELETE', 'HEAD'],
        correct: 1,
        explanation: 'POST crea recursos; GET los lee, PUT o PATCH los modifican y DELETE los elimina.'
      },
      {
        id: 'web_10',
        unit: 'Unidad 3',
        category: 'Backend',
        stem: '¿Qué es una inyección SQL?',
        options: [
          'Una técnica para optimizar consultas',
          'Un ataque que introduce código SQL a través de datos de entrada no validados',
          'Un tipo de índice de base de datos',
          'Una migración automática del esquema'
        ],
        correct: 1,
        explanation:
          'Se evita con consultas parametrizadas o un ORM (Object-Relational Mapping), nunca concatenando la entrada del usuario en la consulta.'
      },
      {
        id: 'web_11',
        unit: 'Unidad 3',
        category: 'Seguridad',
        stem: '¿Para qué sirve HTTPS frente a HTTP?',
        options: [
          'Para que la web cargue sin internet',
          'Para cifrar la comunicación entre navegador y servidor mediante TLS',
          'Para comprimir imágenes',
          'Para que el servidor no necesite dominio'
        ],
        correct: 1,
        explanation:
          'HTTPS añade TLS (Transport Layer Security): cifra los datos en tránsito y autentica al servidor con un certificado.'
      },
      {
        id: 'web_12',
        unit: 'Unidad 3',
        category: 'Seguridad',
        stem: '¿Qué ataque se previene escapando el contenido que el usuario introduce antes de mostrarlo en la página?',
        options: [
          'Denegación de servicio (DoS)',
          'Cross-Site Scripting (XSS)',
          'Fuerza bruta de contraseñas',
          'Phishing'
        ],
        correct: 1,
        explanation:
          'El XSS consiste en inyectar scripts en la página; escapar el HTML (o usar textContent) impide que se ejecuten.'
      }
    ]
  }
];
