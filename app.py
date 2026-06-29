from flask import Flask, render_template  # importar Flask y render_template para servir HTML

app = Flask(__name__)  # crear la aplicación Flask usando el nombre del módulo actual

@app.route('/')  # definir la ruta principal de la aplicación
def index():  # función que responde a la ruta raíz
    return render_template('index.html')  # renderizar la plantilla HTML principal

if __name__ == '__main__':  # comprobar si el script se ejecuta directamente
    app.run(debug=True)  # iniciar el servidor Flask en modo de depuración
