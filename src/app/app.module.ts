import { NgModule, ErrorHandler } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { IonicApp, IonicModule, IonicErrorHandler } from 'ionic-angular';
import { MyApp } from './app.component';
import { Network } from '@ionic-native/network';
import { StatusBar } from '@ionic-native/status-bar';
import { SplashScreen } from '@ionic-native/splash-screen';
import { IonicStorageModule } from '@ionic/storage';
import { HttpModule }        from '@angular/http';
import { SQLite } from '@ionic-native/sqlite';
import { Camera } from '@ionic-native/camera';
import { File } from '@ionic-native/file';
import { Geolocation }        from '@ionic-native/geolocation';
import { DeviceOrientation, DeviceOrientationCompassHeading } from '@ionic-native/device-orientation';
//Class imports
import { AttributeInput }  from '../classes/attribute-input.class';
import { AttributeSchema } from '../classes/attribute-schema.class';
import { ImageTaker }      from '../classes/image-taker.class';
import { LayerList }       from '../classes/layer-list.class';
import { Layer }           from '../classes/layer.class';
import { NativePosition }  from '../classes/native-position.class';
import { Project }         from '../classes/project.class';
import { ProjectList }     from '../classes/project-list.class';
import { User }            from '../classes/user.class';

//Page imports
import { AttributeListPage }  from '../pages/attribute-list/attribute-list';
import { AttributeInputPage } from '../pages/attribute-input/attribute-input';
import { GpsPage }            from '../pages/gps/gps';
import { HomePage }           from '../pages/home/home';
import { LayerPage }          from '../pages/layer/layer';
import { LoginPage }          from '../pages/login/login';
import { MapPage }            from '../pages/map/map';
import { MeasurementsPage }   from '../pages/measurements/measurements'
import { MeasurePanelPage }   from '../pages/measure-panel/measure-panel'
import { NewLayerPage }       from '../pages/new-layer/new-layer';
import { NewProjectPage }     from '../pages/new-project/new-project';
import { ProjectPage }        from '../pages/project/project';
import { ProjectListPage }    from '../pages/project-list/project-list';
import { RegisterPage }       from '../pages/register/register';

//Service imports
import { AppManagerService }       from '../services/app-manager.service';
import { FeatureService }          from '../services/feature/feature.service';
import { FeatureCloudService }     from '../services/feature/feature-cloud.service';
import { FeatureLocalService }     from '../services/feature/feature-local.service'
import { HttpCommunicatorService } from '../services/http-communicator.service'
import { ImageLocalDbService }     from '../services/image/image-local-db.service';
import { ImageLocalService }       from '../services/image/image-local.service';
import { ImageCloudService }       from '../services/image/image-cloud.service';
import { LayerCloudService }       from '../services/layer/layer-cloud.service'
import { LayerLocalService }       from '../services/layer/layer-local.service'
import { LayerService }            from '../services/layer/layer.service'
import { ProjectCloudService }     from '../services/project/project-cloud.service'
import { ProjectLocalService }     from '../services/project/project-local.service'
import { ProjectService }          from '../services/project/project.service'
import { SocketHandlerService }    from '../services/socket-handler.service';
import { SQLControllerService }    from '../services/sql-controller.service';
import { PositionService }         from '../services/position.service';
import { MapWrapperService }       from '../services/map/map-wrapper.service';
import { MapInputService }         from '../services/map/map-input.service';
import { MapSelectService }        from '../services/map/map-select.service';
import { NavigationService }       from '../services/map/navigation.service';
import { MeasurementService }      from '../services/map/measurement.service'
import { ImageService }            from '../services/image/image.service';
import { FeatureModifyService }    from '../services/map/feature-modify.service';
import { OrientationService }      from '../services/orientation.service'
import { AttributeSchemaLocalService } from '../services/attributeSchema/attributeSchema-local.service';
import { AttributeSchemaCloudService } from '../services/attributeSchema/attributeSchema-cloud.service';
import { NmeaService }                 from '../services/nmea.service'
import { ProjectionService }           from '../services/projection.service'
import { BufferService }               from '../services/map/buffer.service'
import { MapInputMeasurementService }  from '../services/map/map-input-measurement.service'

/*dev-code-only-begin*/
import { Test } from '../test'
import { LayerLocalServiceTest } from '../test/spec/layer/layer-local-service'
import { LayerCloudServiceTest } from '../test/spec/layer/layer-cloud-service'
import { LayerServiceTest }      from '../test/spec/layer/layer-service';
import { LayerListClassTest }    from '../test/spec/layer/layer-list-class';

import { ProjectLocalServiceTest } from '../test/spec/project/project-local-service'
import { ProjectCloudServiceTest } from '../test/spec/project/project-cloud-service'
import { ProjectServiceTest }      from '../test/spec/project/project-service'

import { AttributeSchemaClassTest }        from '../test/spec/attributeSchema/attribute-schema-class';
import { AttributeSchemaLocalServiceTest } from '../test/spec/attributeSchema/attributeSchema-local-service';
import { AttributeSchemaCloudServiceTest } from '../test/spec/attributeSchema/attributeSchema-cloud-service';

import { FeatureLocalServiceTest } from '../test/spec/feature/feature-local-service';
import { FeatureCloudServiceTest } from '../test/spec/feature/feature-cloud-service';
import { FeatureServiceTest }      from '../test/spec/feature/feature-service';

import { ImageLocalServiceTest } from '../test/spec/image/image-local-service'
import { ImageCloudServiceTest } from '../test/spec/image/image-cloud-service'
import { ImageServiceTest }      from '../test/spec/image/image-service'

/*dev-code-only-end*/


@NgModule({
  declarations: [
    MyApp,
    AttributeListPage,
    AttributeInputPage,
    GpsPage,
    HomePage,
    LayerPage,
    LoginPage,
    MapPage,
    MeasurePanelPage,
    MeasurementsPage,
    NewLayerPage,
    NewProjectPage,
    ProjectPage,
    ProjectListPage,
    RegisterPage
  ],
  imports: [
    BrowserModule,
    IonicModule.forRoot(MyApp),
    IonicStorageModule.forRoot(),
    HttpModule
  ],
  bootstrap: [IonicApp],
  entryComponents: [
    MyApp,
    AttributeListPage,
    AttributeInputPage,
    GpsPage,
    HomePage,
    LayerPage,
    LoginPage,
    MapPage,
    MeasurePanelPage,
    MeasurementsPage,
    NewLayerPage,
    NewProjectPage,
    ProjectPage,
    ProjectListPage,
    RegisterPage
  ],
  providers: [
    StatusBar,
    SplashScreen,
    Camera,
    File,
    {provide: ErrorHandler, useClass: IonicErrorHandler},
    Network,
    Geolocation,
    DeviceOrientation,
    //Provide services
    AppManagerService,
    FeatureService,
    FeatureCloudService,
    FeatureLocalService,
    NmeaService,
    OrientationService,
    HttpCommunicatorService,
    ImageLocalDbService,
    ImageLocalService,
    ImageCloudService,
    ImageService,
    LayerCloudService,
    LayerLocalService,
    LayerService,
    MeasurementService,
    BufferService,

    ProjectCloudService,
    ProjectLocalService,
    ProjectService,

    AttributeSchemaLocalService,
    AttributeSchemaCloudService,
    SocketHandlerService,
    SQLControllerService,
    PositionService,
    MapInputService,
    MapWrapperService,
    MapSelectService,
    NavigationService,
    FeatureModifyService,
    ProjectionService,
    MapInputMeasurementService,

    //Provide classes
    AttributeInput,
    AttributeSchema,
    ImageTaker,
    LayerList,
    Layer,
    NativePosition,
    Project,
    ProjectList,
    User,
    SQLite,

    /*dev-code-only-begin*/
    Test,
    LayerLocalServiceTest,
    LayerCloudServiceTest,
    LayerServiceTest,
    LayerListClassTest,
    ProjectLocalServiceTest,
    ProjectCloudServiceTest,
    ProjectServiceTest,
    AttributeSchemaClassTest,
    AttributeSchemaLocalServiceTest,
    AttributeSchemaCloudServiceTest,
    FeatureLocalServiceTest,
    FeatureCloudServiceTest,
    FeatureServiceTest,
    ImageLocalServiceTest,
    ImageCloudServiceTest,
    ImageServiceTest
    /*dev-code-only-end*/
  ]
})
export class AppModule {}
