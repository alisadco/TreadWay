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
        stage('Clear old results') {
            steps { dir('results') { deleteDir() } }
        }
        stage('Test') {
            parallel {
                stage('Backend') {
                    steps {
                        sh 'docker build --target test -t treadbay-backend-test backend'
                        // the tests start their own Postgres, so they need Docker
                        sh '''docker run --name treadbay-backend-test-$TAG -v /var/run/docker.sock:/var/run/docker.sock \\
                            --add-host host.docker.internal:host-gateway -e TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal \\
                            treadbay-backend-test'''
                    }
                    post {
                        always {
                            sh '''mkdir -p results/backend
                                docker cp treadbay-backend-test-$TAG:/app/target/surefire-reports results/backend || true
                                docker cp treadbay-backend-test-$TAG:/app/target/failsafe-reports results/backend || true
                                docker rm -f -v treadbay-backend-test-$TAG'''
                        }
                    }
                }
                stage('Frontend') {
                    steps {
                        sh 'docker build --target test -t treadbay-frontend-test frontend'
                        sh 'docker run --rm treadbay-frontend-test npm run lint'
                        sh 'docker run --name treadbay-frontend-test-$TAG treadbay-frontend-test'
                    }
                    post {
                        always {
                            sh '''mkdir -p results/frontend
                                docker cp treadbay-frontend-test-$TAG:/app/TEST-frontend.xml results/frontend || true
                                docker rm -f -v treadbay-frontend-test-$TAG'''
                        }
                    }
                }
            }
        }
        stage('Build') {
            steps { sh '$E2E build' }
        }
        stage('Browser tests') {
            steps { sh '$E2E run --name treadbay-e2e-test-$TAG e2e' }
            post {
                failure { sh '$E2E logs --no-color --tail 200 backend web' }
                always {
                    sh '''mkdir -p results/browser
                        docker cp treadbay-e2e-test-$TAG:/e2e/TEST-browser.xml results/browser || true
                        docker rm -f -v treadbay-e2e-test-$TAG || true'''
                    sh '$E2E down -v'   // only the throwaway test containers and their database
                }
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
    post {
        always {
            // the build's Test Result page, with plain names
            sh 'find results -name "TEST-*.xml" -exec perl -i deploy/readable-results.pl {} + || true'
            junit 'results/**/TEST-*.xml'
        }
    }
}
