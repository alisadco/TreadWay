# Deploying to TrueNAS with Jenkins

Jenkins runs as a container on TrueNAS and uses the server's own Docker. Every 5 minutes it looks for new commits on `main`, then:

1. runs the backend and frontend tests
2. builds the backend and web images
3. starts them with an empty database and tests them in a real browser
4. deploys those same images, and waits until the app answers

If a step fails, it stops there. A failed test never reaches the live app.

You need TrueNAS SCALE 24.10 or newer, with an apps pool chosen under **Apps > Configuration**.

## 1. Prepare the database folder

In the TrueNAS web page, create a dataset for the database, such as `tank/apps/treadbay-db`, with the **Generic** preset. Postgres can't use a dataset with SMB or Apps permissions. Its path is then `/mnt/tank/apps/treadbay-db`.

## 2. Start Jenkins

Copy [jenkins.yaml](jenkins.yaml) to a folder on the server. In **System > Shell**, go to that folder and run:

```sh
sudo env DOCKER_GID=$(stat -c %g /var/run/docker.sock) docker compose -f jenkins.yaml up -d --build
sudo docker exec jenkins-jenkins-1 cat /var/jenkins_home/secrets/initialAdminPassword
```

Open `http://<truenas-ip>:8090`, enter that password, choose **Install suggested plugins** and create your login.

Whoever controls this Jenkins controls the whole server, so use a strong password and never open port 8090 to the internet.

**Already have Jenkins on TrueNAS?** It also works if its container has the Docker command line with the compose and buildx plugins, access to `/var/run/docker.sock`, and the Pipeline, Git, Credentials Binding, Plain Credentials, Timestamper and JUnit plugins. The standard Jenkins app doesn't include Docker.

## 3. Add the settings

Copy [.env.example](.env.example) to a file on your computer and fill it in:

| Setting | Meaning |
|---|---|
| `DB_PASSWORD` | A long random password of letters and numbers. Postgres only reads it the first time, so changing it here later locks the app out. |
| `DATA_DIR` | The dataset path from step 1 |
| `WEB_PORT` | The port for the app, 8088 unless you change it |
| `TWILIO_...` | Leave empty until text messages are set up |

In Jenkins, open **Manage Jenkins > Credentials > System > Global credentials > Add Credentials**, choose **Secret file**, upload the file and set the ID to `treadbay-env`. Keep a copy of the password somewhere safe, and never commit the file.

## 4. Create the job

1. Choose **New Item**, name it `treadbay`, pick **Pipeline**.
2. Under **Pipeline**, choose **Pipeline script from SCM**, then **Git**.
3. Repository URL: `https://github.com/alisadco/TreadWay.git`. Branch: `*/main`. Script path: `Jenkinsfile`.
4. Save and press **Build Now** once. After that it checks GitHub by itself.

The first build downloads everything and takes the longest. The app is then at `http://<truenas-ip>:8088`.

## Good to know

- **Test results:** open a build and choose **Test Result**. The job page shows a graph over time.
- **Backups:** add a periodic snapshot task for the database dataset. Updates can change the database, and a snapshot is the only way to undo that.
- **Going back a version:** each build keeps its images, tagged with the build number. In a copy of this repository on the server, with your settings file next to it, run this with the number you want:

  ```sh
  sudo env TAG=41 docker compose -p treadbay --env-file .env -f deploy/compose.yaml up -d --wait
  ```

  This doesn't undo database changes. If the newer version made any, the older one may not start.
- **Disk space:** old images add up. This removes TreadBay images that are over a week old and not running:

  ```sh
  sudo docker image prune -a --filter label=app=treadbay --filter until=168h
  ```
- **Camera VIN scanning** needs `https://`, because browsers block the camera on plain `http://`. Put the app behind an HTTPS proxy to use it.
