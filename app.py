from flask import Flask, render_template, request, jsonify
import joblib
import numpy as np
import os

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

ridge_model = joblib.load(os.path.join(BASE_DIR, "ridge.pkl"))
lasso_model = joblib.load(os.path.join(BASE_DIR, "lasso.pkl"))


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json()

        model_type = data.get("model", "").strip().lower()
        tv = float(data.get("tv", 0))
        radio = float(data.get("radio", 0))
        newspaper = float(data.get("newspaper", 0))

        features = np.array([[tv, radio, newspaper]])

        if model_type == "ridge":
            prediction = ridge_model.predict(features)
            model_name = "Ridge Regression"
        elif model_type == "lasso":
            prediction = lasso_model.predict(features)
            model_name = "Lasso Regression"
        else:
            return jsonify({"error": "Invalid model selected"}), 400

        return jsonify({
            "model": model_name,
            "prediction": round(float(prediction[0]), 2)
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True)
