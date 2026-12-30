pipeline {
  agent any

  options {
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '10'))
    timeout(time: 20, unit: 'MINUTES')
    timestamps()
  }

  environment {
    CI = 'true'
    DEPLOY_USER = 'phyqnorth'
    DEPLOY_HOST = '200.141.7.200'
    REMOTE_BASE = '/srv/phyqnorth'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install') {
      steps {
        sh 'npm ci --no-audit --no-fund'
      }
    }

    stage('Test') {
      steps {
        sh 'npm test'
      }
    }

    stage('Build') {
      steps {
        sh 'npm run build'
        sh 'test -f dist/index.html'
      }
    }

    stage('Deploy PhyQNorth') {
      when {
        branch 'main'
      }
      steps {
        sh '''
          set -euo pipefail
          SHA="${GIT_COMMIT}"
          DEST="${REMOTE_BASE}/releases/${SHA}"
          ssh -o BatchMode=yes "${DEPLOY_USER}@${DEPLOY_HOST}" "mkdir -p '${DEST}'"
          rsync -az --delete \
            --exclude='.git' \
            --exclude='node_modules' \
            --exclude='.data' \
            --exclude='.env*' \
            ./ "${DEPLOY_USER}@${DEPLOY_HOST}:${DEST}/"
          ssh -o BatchMode=yes "${DEPLOY_USER}@${DEPLOY_HOST}" bash -s -- "${REMOTE_BASE}" "${DEST}" << 'EOS'
set -euo pipefail
BASE="$1"
DEST="$2"
cd "${DEST}"
npm ci --omit=dev --no-audit --no-fund
ln -sfn "${DEST}" "${BASE}/.current-next"
mv -Tf "${BASE}/.current-next" "${BASE}/current"
sudo /usr/bin/systemctl restart phyqnorth-web.service
for i in $(seq 1 15); do
  CODE=$(curl -sS -o /dev/null -w "%{http_code}" http://127.0.0.1:3030/ || echo 000)
  if [ "${CODE}" = "200" ] || [ "${CODE}" = "301" ] || [ "${CODE}" = "302" ]; then
    echo "HEALTH_OK HTTP=${CODE}"
    break
  fi
  sleep 2
done
sudo /usr/bin/systemctl is-active phyqnorth-web.service
ls -1dt "${BASE}/releases"/* | tail -n +6 | xargs -r rm -rf
echo "Deployed PhyQNorth ${DEST}"
EOS
        '''
      }
    }
  }

  post {
    always {
      cleanWs(deleteDirs: true, notFailBuild: true)
    }
  }
}
