# Archivo MCOC · Interfaz

Web estática de preparación y consulta del archivo privado `TheShori/mcoc-extractor`.

- GitHub Pages sirve únicamente la interfaz, sin imágenes privadas ni credenciales.
- Para consultar el catálogo se introduce un token fine-grained limitado al repositorio de datos, con Contents: read. Se conserva solo en memoria de la pestaña y se borra al recargar.
- APK/APKM hasta 1,9 GiB: subida nativa en Releases. Los mayores se preparan en partes de 1 GiB junto a un manifiesto de tamaños. No se lee el archivo completo en memoria.
- La publicación de una etiqueta `upload-...` ejecuta `archivar.yml` en el repositorio de datos.
- Los originales nuevos se guardan en Releases privadas. El catálogo y las miniaturas están en la rama privada `catalogue`.
- La identidad de imágenes estáticas es SHA-256 de dimensiones y píxeles RGBA exactos; animaciones y vídeos usan SHA-256 de bytes. Un cambio de nombre o compresión PNG no crea una novedad.
- Una imagen que reaparece después de desaparecer tampoco cuenta como nueva. Cada versión guarda presencia y novedades respecto a todo el histórico.
- La galería muestra vistas previas reducidas. Los originales se descargan en ZIP por versión. No se promete compatibilidad con recursos cifrados ni con archivos que el juego descarga aparte del APK.
