---
date: 2024-06-16
updated: 2026-12-07
description: "Use Bicep helper modules for repetitive tasks like formatting IP addresses and dates, or handling naming conventions."
---

## What is Azure Bicep?

[Bicep](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/overview?tabs=bicep) is Microsoft's language for deploying Azure resources. You describe the resources you want, and Azure works out how to create or update them.

Update, December 2026: Bicep now has user-defined functions, which do this job without a module. I wrote about the switch in [[Create User Defined Functions with Azure Bicep|Create User Defined Functions with Azure Bicep]]. Modules are still the right tool when the shared code deploys resources.

```bicep storage-account.bicep
@description('Optional. The location of the resource to be deployed in to.')
param location string = resourceGroup().location

@description('Required. The name of the Storage Account resource.')
param storageAccountName string

@description('Optional. Network rules for the Storage Account.')
param networkAcls object = {}

resource storageAccount 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageAccountName
  location: location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    accessTier: 'Hot'
    networkAcls: empty(networkAcls) ? null : networkAcls
  }
}
```

A Bicep resource that deploys a standard Azure Storage account.

## What are Bicep modules?

Modules are Bicep files deployed from another Bicep file. They hide deployment details so the calling file stays readable, and let you reuse code across deployments. See the [Bicep module docs](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/modules) for the full details.

```bicep main.bicep
var storageAccountName = 'toylaunch${uniqueString(resourceGroup().id)}'

module storageAccountModule '../storage-account.bicep' = {
  name: 'storageDeploy'
  params: {
    storageAccountName: storageAccountName
  }
}
```

The basic syntax for a Storage Account module. The snippet uses the resource from `storage-account.bicep` directly.

## Why should I use modules?

Beyond readability and reuse, modules keep your main files flatter. They also let you create _helper modules_.

A helper module deploys no Azure resources. It handles repetitive work, like returning values in the format you need.

This helps when you need the same values across a codebase, such as IP addresses, dates and resource naming conventions. Each one expects a specific format, and the bigger the codebase gets, the more places you have to keep it right.

## Problem

Each resource expects IP addresses in its own format, and getting one wrong means a failed deployment or a service that can't be reached. For example:

```bicep main.bicep
module storageAccountModule '../storage-account.bicep' = {
  name: 'storageDeploy'
  params: {
    storageAccountName: storageAccountName
    networkAcls: {
      defaultAction: 'Deny'
      // ipRules: IPRule[]
      ipRules: [
        {
          action: 'Allow'
          value: '192.0.2.0/24'
        }
      ]
    }
  }
}
```

The `IPRule` arrays are made up of objects with two values inside: **action** and **value**. Action is `'Allow'` or `'Deny'`, and value is the IP or IP range in [CIDR](https://en.wikipedia.org/wiki/Classless_Inter-Domain_Routing) format.

That configuration is valid for storage accounts, but it doesn't work for Cosmos DB:

```bicep main.bicep
module cosmos '../cosmos.bicep' = {
  name: 'cosmosDeploy'
  params: {
    cosmosAccountName: cosmosAccountName
    // ipRules: IPRule[]
    ipRules: [
      {
        ipAddressOrRange: '192.0.2.0/24'
      }
    ]
  }
}
```

Here, `ipAddressOrRange` is the only valid field in `IPRule`.

## Solution

Instead of copying a big list of IP addresses to the top of every Bicep file, put the list and the formatting in a helper module.

```bicep ip-range-helper.bicep
var whiteListedIps = [
  {
    Name: 'Rule1'
    CIDR: '192.0.2.0/24'
    StartIP: '192.0.2.0'
    EndIP: '192.0.2.255'
  }
]

var cosmosFormat = [for address in whiteListedIps: {
  ipAddressOrRange: address.CIDR
}]

var storageFormat = [for address in whiteListedIps: {
  value: address.CIDR
  action: 'Allow'
}]

output cosmosFormat array = cosmosFormat
output storageFormat array = storageFormat
```

Now to consume this module:

```bicep main.bicep
module ipRangeHelper '../ip-range-helper.bicep' = {
  name: 'ip-ranges'
}

module storageAccountModule '../storage-account.bicep' = {
  name: 'storageDeploy'
  params: {
    storageAccountName: storageAccountName
    networkAcls: {
      defaultAction: 'Deny'
      ipRules: ipRangeHelper.outputs.storageFormat
    }
  }
}

module cosmos '../cosmos.bicep' = {
  name: 'cosmosDeploy'
  params: {
    cosmosAccountName: cosmosAccountName
    ipRules: ipRangeHelper.outputs.cosmosFormat
  }
}
```

Add an address to the list once, and every resource that uses the helper picks it up on its next deployment.
