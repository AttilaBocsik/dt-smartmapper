import { Injectable } from '@angular/core';

import { LayerLocalServiceTest } from './spec/layer/layer-local-service'
import { LayerCloudServiceTest } from './spec/layer/layer-cloud-service'
import { LayerServiceTest } from './spec/layer/layer-service';
import { LayerListClassTest } from './spec/layer/layer-list-class';

import { ProjectLocalServiceTest } from './spec/project/project-local-service'
import { ProjectCloudServiceTest } from './spec/project/project-cloud-service'
import { ProjectServiceTest } from './spec/project/project-service'

import { AttributeSchemaClassTest } from './spec/attributeSchema/attribute-schema-class';
import { AttributeSchemaLocalServiceTest } from './spec/attributeSchema/attributeSchema-local-service';
import { AttributeSchemaCloudServiceTest } from './spec/attributeSchema/attributeSchema-cloud-service';
import { FeatureLocalServiceTest } from './spec/feature/feature-local-service';
import { FeatureCloudServiceTest } from './spec/feature/feature-cloud-service';
import { ImageLocalServiceTest } from './spec/image/image-local-service';
import { ImageCloudServiceTest } from './spec/image/image-cloud-service';
import { ImageServiceTest } from './spec/image/image-service';
import { FeatureServiceTest } from './spec/feature/feature-service';

@Injectable()
export class Test {


  constructor(private projectLocalServiceTest:ProjectLocalServiceTest,
    private projectCloudServiceTest:ProjectCloudServiceTest,
    private layerCloudServiceTest:LayerCloudServiceTest,
    private layerLocalServiceTest:LayerLocalServiceTest,
    private projectServiceTest:ProjectServiceTest,
    private attributeSchemaClassTest:AttributeSchemaClassTest,
    private layerListClassTest:LayerListClassTest,
    private attributeSchemaLocalServiceTest: AttributeSchemaLocalServiceTest,
    private attributeSchemaCloudServiceTest: AttributeSchemaCloudServiceTest,
    private layerServiceTest: LayerServiceTest,
    private featureLocalServiceTest:FeatureLocalServiceTest,
    private featureCloudServiceTest:FeatureCloudServiceTest,
    private imageLocalServiceTest: ImageLocalServiceTest,
    private imageCloudServiceTest:ImageCloudServiceTest,
    private imageServiceTest:ImageServiceTest,
    private featureServiceTest:FeatureServiceTest)
  {

  }

  async runTests()
  {
    /*await this.runTestCasePackage(this.projectLocalServiceTest.getTests(), 'project-local.service')
    await this.runTestCasePackage(this.projectCloudServiceTest.getTests(), 'project-cloud.service')
    await this.runTestCasePackage(this.projectServiceTest.getTests(), 'project.service')

    await this.runTestCasePackage(this.attributeSchemaCloudServiceTest.getTests(), 'attributeSchema-cloud.service')
    await this.runTestCasePackage(this.attributeSchemaLocalServiceTest.getTests(), 'attributeSchema-local.service')
    await this.runTestCasePackage(this.attributeSchemaClassTest.getTests(), 'attribute-schema.class')

    await this.runTestCasePackage(this.layerLocalServiceTest.getTests(), 'layer-local.service')
    await this.runTestCasePackage(this.layerCloudServiceTest.getTests(), 'layer-cloud.service')
    await this.runTestCasePackage(this.layerServiceTest.getTests(), 'layer.service')
    await this.runTestCasePackage(this.layerListClassTest.getTests(), 'layer-list.class')*/

    //await this.runTestCasePackage(this.featureLocalServiceTest.getTests(), 'feature-local.service')
    //await this.runTestCasePackage(this.featureCloudServiceTest.getTests(), 'feature-cloud.service')
    //await this.runTestCasePackage(this.featureServiceTest.getTests(), 'feature.service')

    await this.runTestCasePackage(this.imageCloudServiceTest.getTests(), 'image-cloud.service')
    await this.runTestCasePackage(this.imageLocalServiceTest.getTests(), 'image-local.service')
    await this.runTestCasePackage(this.imageServiceTest.getTests(), 'image.service')

  }

  async runTestCasePackage(testCases:Array<Function>, packageName:string)
  {
    return new Promise<boolean>(async (resolve:Function) => {
      console.log('Test the '+packageName+' methods...')
      let testSucc = 0
      let testFail = 0
      for(let i = 0; i < testCases.length; i++) {
        let testRes = await testCases[i]()
        console.log(testRes.message)
        if( testRes.success) testSucc++
        if(!testRes.success) testFail++
      }
      console.log(packageName, 'succ/fail: ', testSucc, '/', testFail )
      return resolve(true)
    })
  }

}
