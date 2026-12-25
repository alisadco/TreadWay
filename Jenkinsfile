// Runs on the Jenkins container described in deploy/README.md, using the server's own Docker.
pipeline {
    agent any
    triggers { pollSCM('H/5 * * * *') }   // look for new commits every 5 minutes
    options {
        disableConcurrentBuilds()
        timestamps()
        timeout(time: 45, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '30'))
    }
    environment {
        TAG = "${env.BUILD_NUMBER}"
        E2E = 'docker compose -p treadbay-e2e -f compose.e2e.yaml'
        APP = 'docker compose -p treadbay -f deploy/compose.yaml'
    }
    stages {
        stage('Test') {
            parallel {
                stage('Backend') {
                    steps {
                        sh 'docker build --target test -t treadbay-backend-test backend'
                        // the tests start their own Postgres, so they need Docker
                        sh '''docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \\
                            --add-host host.docker.internal:host-gateway -e TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal \\
                            treadbay-backend-test'''
                    }
                }
                stage('Frontend') {
                    steps { sh 'docker build --target test --output type=cacheonly frontend' }
                }
            }
        }
        stage('Build') {
            steps { sh '$E2E build' }
        }
        stage('Browser tests') {
            steps { sh '$E2E run --rm e2e' }
            post {
                failure { sh '$E2E logs --no-color --tail 200 backend web' }
                always { sh '$E2E down -v' }   // only the throwaway test containers and their database
            }
        }
        stage('Deploy') {
            when { expression { env.GIT_BRANCH?.endsWith('main') } }
            steps {
                // starts the same images the browser tests just used, and waits until the app answers
                withCredentials([file(credentialsId: 'treadbay-env', variable: 'ENV_FILE')]) {
                    sh '''
                        $APP --env-file "$ENV_FILE" up -d --wait --wait-timeout 180 || {
                            $APP --env-file "$ENV_FILE" logs --no-color --tail 200 backend web
                            exit 1
                        }
                    '''
                }
            }
        }
    }
}
