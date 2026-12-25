pipeline {
  agent any
  options { timestamps(); disableConcurrentBuilds(); timeout(time: 45, unit: 'MINUTES') }
  triggers { githubPush() }
  environment {
    REGISTRY = 'docker.io'
    IMAGE_PREFIX = "hadiatufail1517/noteflow"
    IMAGE_TAG = "${env.BUILD_NUMBER}-local"
    KUBE_NAMESPACE = 'noteflow'
  }
  stages {
    stage('Checkout') {
      steps {
        checkout scm
        script { env.IMAGE_TAG = "${env.BUILD_NUMBER}-${env.GIT_COMMIT.take(7)}" }
        echo "Repository: ${scm.userRemoteConfigs[0].url}"
        echo "Branch: ${env.BRANCH_NAME ?: env.GIT_BRANCH}"
        echo "Checkout: ${env.GIT_COMMIT}"
      }
    }
    stage('Build services') {
      steps {
        sh 'docker build -t noteflow-api:${BUILD_NUMBER} backend'
        sh 'docker build -t noteflow-notifications:${BUILD_NUMBER} notifications'
        sh 'docker build -t noteflow-web:${BUILD_NUMBER} frontend'
        sh 'docker pull postgres:16-alpine'
      }
    }
    stage('Unit and API tests') {
      steps {
        sh 'docker compose up -d --build database api'
        sh 'until curl -fsS http://127.0.0.1:5000/health; do sleep 2; done'
        sh 'mkdir -p test-results'
        sh 'docker run --rm --network host -v "$PWD:/workspace" -w /workspace python:3.12-slim sh -c "pip install -r requirements-dev.txt && pytest -q tests --junitxml=test-results/unit.xml"'
      }
      post { always { junit allowEmptyResults: true, testResults: 'test-results/unit.xml' } }
    }
    stage('Functional tests') {
      steps {
        sh 'docker compose up -d --build database api notifications web'
        sh 'mkdir -p test-results screenshots'
        sh 'docker run --rm --network host -v "$PWD:/workspace" -w /workspace python:3.12-slim sh -c "apt-get update && apt-get install -y chromium chromium-driver && pip install -r requirements-dev.txt && pytest -q tests/functional --junitxml=test-results/functional.xml"'
      }
      post { always { junit allowEmptyResults: true, testResults: 'test-results/functional.xml'; archiveArtifacts allowEmptyArchive: true, artifacts: 'screenshots/*.png' } }
    }
    stage('Publish images') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'dockerhub', usernameVariable: 'DH_USER', passwordVariable: 'DH_TOKEN')]) {
          sh 'echo "$DH_TOKEN" | docker login -u "$DH_USER" --password-stdin'
          sh 'docker tag noteflow-api:${BUILD_NUMBER} "$IMAGE_PREFIX-api:$IMAGE_TAG"'
          sh 'docker tag noteflow-notifications:${BUILD_NUMBER} "$IMAGE_PREFIX-notifications:$IMAGE_TAG"'
          sh 'docker tag noteflow-web:${BUILD_NUMBER} "$IMAGE_PREFIX-web:$IMAGE_TAG"'
          sh 'docker push "$IMAGE_PREFIX-api:$IMAGE_TAG"'
          sh 'docker push "$IMAGE_PREFIX-notifications:$IMAGE_TAG"'
          sh 'docker push "$IMAGE_PREFIX-web:$IMAGE_TAG"'
        }
      }
    }
    stage('Deploy to Minikube') {
      steps {
        withCredentials([string(credentialsId: 'noteflow-auth-secret', variable: 'AUTH_SECRET'), string(credentialsId: 'gemini-api-key', variable: 'LLM_API_KEY')]) {
          sh 'kubectl apply -f k8s/namespace.yaml'
          sh 'kubectl -n "$KUBE_NAMESPACE" create secret generic noteflow-secrets --from-literal=AUTH_SECRET="$AUTH_SECRET" --from-literal=LLM_API_KEY="$LLM_API_KEY" --dry-run=client -o yaml | kubectl apply -f -'
          sh 'kubectl apply -f k8s/app.yaml'
          sh 'kubectl -n "$KUBE_NAMESPACE" set image deployment/noteflow-api api="$IMAGE_PREFIX-api:$IMAGE_TAG"'
          sh 'kubectl -n "$KUBE_NAMESPACE" set image deployment/noteflow-notifications notifications="$IMAGE_PREFIX-notifications:$IMAGE_TAG"'
          sh 'kubectl -n "$KUBE_NAMESPACE" set image deployment/noteflow-web web="$IMAGE_PREFIX-web:$IMAGE_TAG"'
          sh 'kubectl -n "$KUBE_NAMESPACE" rollout status deployment/noteflow-api --timeout=180s'
          sh 'kubectl -n "$KUBE_NAMESPACE" rollout status deployment/noteflow-notifications --timeout=180s'
          sh 'kubectl -n "$KUBE_NAMESPACE" rollout status deployment/noteflow-web --timeout=180s'
        }
      }
    }
    stage('Deploy monitoring') {
      steps { sh 'kubectl apply -f monitoring/k8s/'; sh 'kubectl -n "$KUBE_NAMESPACE" rollout status deployment/prometheus --timeout=120s'; sh 'kubectl -n "$KUBE_NAMESPACE" rollout status deployment/grafana --timeout=120s' }
    }
    stage('Smoke test') {
      steps { sh 'kubectl -n "$KUBE_NAMESPACE" run pipeline-smoke --rm -i --restart=Never --image=curlimages/curl:8.11.1 -- curl -fsS http://noteflow-api:5000/health' }
    }
  }
  post {
    always { sh 'docker logout || true'; archiveArtifacts allowEmptyArchive: true, artifacts: 'test-results/*.xml,screenshots/*.png' }
    cleanup { sh 'docker compose down --remove-orphans || true' }
  }
}
