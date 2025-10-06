import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, AlertController,LoadingController } from 'ionic-angular';
import { ProjectList } from '../../classes/project-list.class'
import { Project } from '../../classes/project.class'
import { NewProjectPage } from '../new-project/new-project'
import { ProjectListItem } from '../../models/project-list-item.model'
import { ProjectPage } from '../project/project'
import { ProjectService } from '../../services/project/project.service'
import { User } from '../../classes/user.class';
import { MapWrapperService } from '../../services/map/map-wrapper.service'
import { MapInputService } from '../../services/map/map-input.service'
import { MapSelectService } from '../../services/map/map-select.service'
import { NavigationService } from '../../services/map/navigation.service'

@Component({
  selector: 'page-project-list',
  templateUrl: 'project-list.html',
})
export class ProjectListPage {
  public projectType:string = 'own';
  constructor(private navCtrl: NavController,
    public loadingCtrl: LoadingController,
    private alertController:AlertController,
    private projectList:ProjectList,
    private project:Project,
    private projectService:ProjectService,
    private user: User,
    private mapWrapperService:MapWrapperService,
    private mapInputService:MapInputService,
    private mapSelectService:MapSelectService,
    private navigationService:NavigationService,    
    private navParams: NavParams) {
      
  }  
  async ionViewDidLoad() {
    if(this.user.getIsLoggedIn()) {     
      console.log(this.projectType);
      await this.projectService.prepareProjectList()
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  newProjectClick(event:any)
  {
    if(this.user.getIsLoggedIn()) {
      this.navCtrl.push(NewProjectPage)
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  async openProjectClick(project:ProjectListItem)
  {
    if(this.user.getIsLoggedIn()) {
      let loading = this.loadingCtrl.create({ content: 'Projekt betöltése...' })
      loading.present()
      await this.projectService.open(project.uuid, project.clientId)
      await this.mapWrapperService.init()
      await this.mapSelectService.init()
      await this.navigationService.init()
      await this.mapInputService.init()
      loading.dismiss()

      this.navCtrl.setRoot(ProjectPage)
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  showErrorDialog(text:string)
  {
    let alert = this.alertController.create({
      title: 'Error',
      message: text,
      buttons: [
        {
          text: 'Ok',
          role: 'cancel',
          handler: data => {

          }
        }
      ]
    })
    alert.present()
  }
  changeProjectType(type:string){     
    let projectType = (type === 'local' || type === 'synced') ? 'own' : 'available';
    return (projectType == this.projectType) ? true : false;
  }
}
