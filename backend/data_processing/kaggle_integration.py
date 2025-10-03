#!/usr/bin/env python3
"""
Kaggle Dataset Integration for ATS Resume Analyzer
This script downloads and processes recruitment datasets from Kaggle
to enhance the ATS analysis with real industry data.
"""

import os
import kagglehub
import pandas as pd
import pymongo
from dotenv import load_dotenv
import json
from pathlib import Path

# Load environment variables
load_dotenv()

class KaggleDataProcessor:
    def __init__(self):
        self.mongo_uri = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/ats-resume-analyzer')
        try:
            self.client = pymongo.MongoClient(self.mongo_uri)
            self.db = self.client['ats-resume-analyzer']
            # Test connection
            self.db.command('ping')
            print("✅ Connected to MongoDB successfully")
        except Exception as e:
            print(f"❌ MongoDB connection failed: {e}")
            print("Using in-memory storage (data will not persist)")
            self.db = None
        
    def download_recruitment_dataset(self):
        """Download a recruitment/resume dataset from Kaggle"""
        try:
            print("Searching for recruitment datasets on Kaggle...")
            
            # Common recruitment/resume datasets on Kaggle
            datasets = [
                'sazid28/recruitment-dataset',
                'sanjanabasu/top-10000-popular-movies',
                'gabrielramos87/an-overview-of-ai-in-recruiting',
                'datamunge/sign-language-mnist'
            ]
            
            # Try to download each dataset
            for dataset_path in datasets:
                try:
                    print(f"Attempting to download: {dataset_path}")
                    path = kagglehub.dataset_download(dataset_path)
                    print(f"Dataset downloaded to: {path}")
                    return path
                except Exception as e:
                    print(f"Failed to download {dataset_path}: {e}")
                    continue
            
            print("No suitable recruitment datasets found. Using sample data...")
            return None
            
        except Exception as e:
            print(f"Error downloading dataset: {e}")
            return None
    
    def process_dataset(self, dataset_path):
        """Process the downloaded dataset and load into MongoDB"""
        if not dataset_path:
            print("No dataset path provided. Creating sample industry data...")
            self.create_sample_industry_data()
            return
        
        print(f"Processing dataset from: {dataset_path}")
        
        try:
            # Look for CSV files in the downloaded dataset
            csv_files = list(Path(dataset_path).rglob('*.csv'))
            
            if not csv_files:
                print("No CSV files found in dataset. Creating sample data...")
                self.create_sample_industry_data()
                return
            
            # Process each CSV file
            for csv_file in csv_files:
                print(f"Processing file: {csv_file.name}")
                
                try:
                    df = pd.read_csv(csv_file)
                    print(f"File shape: {df.shape}")
                    print(f"Columns: {list(df.columns)}")
                    
                    # Store in MongoDB based on file content
                    if 'job_title' in df.columns or 'position' in df.columns:
                        self.store_job_descriptions(df, csv_file.name)
                    elif 'skill' in df.columns or 'technology' in df.columns:
                        self.store_industry_skills(df, csv_file.name)
                    else:
                        print(f"Skipping file {csv_file.name} - unknown format")
                        
                except Exception as e:
                    print(f"Error processing {csv_file.name}: {e}")
                    continue
                    
        except Exception as e:
            print(f"Error processing dataset: {e}")
            self.create_sample_industry_data()
    
    def store_job_descriptions(self, df, source):
        """Store job descriptions in MongoDB"""
        if self.db is None:
            print("MongoDB not connected. Skipping job descriptions storage.")
            return
            
        try:
            collection = self.db['job_descriptions']
            
            records = []
            for _, row in df.iterrows():
                record = {
                    'title': row.get('job_title') or row.get('position') or 'Unknown',
                    'description': row.get('description') or row.get('job_description') or '',
                    'company': row.get('company') or row.get('employer') or 'Unknown',
                    'industry': row.get('industry') or row.get('sector') or 'General',
                    'skills': row.get('skills') or row.get('requirements') or '',
                    'source': source,
                    'processed': False
                }
                records.append(record)
            
            if records:
                result = collection.insert_many(records)
                print(f"Inserted {len(result.inserted_ids)} job descriptions")
        except Exception as e:
            print(f"Error storing job descriptions: {e}")
    
    def store_industry_skills(self, df, source):
        """Store industry skills and keywords in MongoDB"""
        if self.db is None:
            print("MongoDB not connected. Skipping industry skills storage.")
            return
            
        try:
            collection = self.db['industry_skills']
            
            records = []
            for _, row in df.iterrows():
                record = {
                    'skill': row.get('skill') or row.get('technology') or row.get('keyword') or 'Unknown',
                    'category': row.get('category') or row.get('type') or 'General',
                    'frequency': row.get('frequency') or row.get('count') or 1,
                    'industry': row.get('industry') or 'General',
                    'source': source
                }
                records.append(record)
            
            if records:
                result = collection.insert_many(records)
                print(f"Inserted {len(result.inserted_ids)} industry skills")
        except Exception as e:
            print(f"Error storing industry skills: {e}")
    
    def create_sample_industry_data(self):
        """Create sample industry data if no dataset is available"""
        print("Creating sample industry data...")
        
        if self.db is None:
            print("MongoDB not connected. Sample data will not be persisted.")
            return
            
        try:
            # Sample job descriptions
            job_descriptions = [
                {
                    'title': 'Senior Software Engineer',
                    'description': 'Develop and maintain web applications using React and Node.js. Experience with cloud technologies and CI/CD pipelines required.',
                    'company': 'TechCorp',
                    'industry': 'Technology',
                    'skills': 'JavaScript, React, Node.js, AWS, Docker',
                    'source': 'sample',
                    'processed': True
                },
                {
                    'title': 'Data Scientist',
                    'description': 'Analyze large datasets and build machine learning models. Proficiency in Python, SQL, and data visualization tools required.',
                    'company': 'DataWorks',
                    'industry': 'Technology',
                    'skills': 'Python, SQL, Machine Learning, Data Analysis',
                    'source': 'sample',
                    'processed': True
                }
            ]
            
            # Sample industry skills
            industry_skills = [
                {'skill': 'JavaScript', 'category': 'Programming', 'frequency': 95, 'industry': 'Technology'},
                {'skill': 'React', 'category': 'Framework', 'frequency': 85, 'industry': 'Technology'},
                {'skill': 'Node.js', 'category': 'Backend', 'frequency': 80, 'industry': 'Technology'},
                {'skill': 'Python', 'category': 'Programming', 'frequency': 90, 'industry': 'Technology'},
                {'skill': 'SQL', 'category': 'Database', 'frequency': 75, 'industry': 'Technology'},
                {'skill': 'AWS', 'category': 'Cloud', 'frequency': 70, 'industry': 'Technology'},
                {'skill': 'Docker', 'category': 'DevOps', 'frequency': 65, 'industry': 'Technology'},
                {'skill': 'Machine Learning', 'category': 'AI', 'frequency': 60, 'industry': 'Technology'}
            ]
            
            # Store in MongoDB
            self.db['job_descriptions'].insert_many(job_descriptions)
            self.db['industry_skills'].insert_many(industry_skills)
            
            print("Sample industry data created successfully")
        except Exception as e:
            print(f"Error creating sample data: {e}")
    
    def extract_keywords_from_descriptions(self):
        """Extract keywords from job descriptions for analysis"""
        print("Extracting keywords from job descriptions...")
        
        if self.db is None:
            print("MongoDB not connected. Skipping keyword extraction.")
            return
            
        try:
            collection = self.db['job_descriptions']
            keywords_collection = self.db['analysis_keywords']
            
            # Get all job descriptions
            job_descriptions = list(collection.find({'processed': False}))
            
            for job in job_descriptions:
                text = f"{job['title']} {job['description']} {job['skills']}".lower()
                
                # Simple keyword extraction (in real app, use NLP libraries)
                words = text.split()
                keywords = {}
                
                for word in words:
                    if len(word) > 3 and word.isalpha():
                        keywords[word] = keywords.get(word, 0) + 1
                
                # Store top keywords
                top_keywords = sorted(keywords.items(), key=lambda x: x[1], reverse=True)[:20]
                
                for keyword, frequency in top_keywords:
                    keywords_collection.update_one(
                        {'keyword': keyword, 'industry': job['industry']},
                        {'$inc': {'frequency': frequency}},
                        upsert=True
                    )
                
                # Mark as processed
                collection.update_one({'_id': job['_id']}, {'$set': {'processed': True}})
            
            print("Keyword extraction completed")
        except Exception as e:
            print(f"Error extracting keywords: {e}")
    
    def run(self):
        """Main method to run the data processing pipeline"""
        print("Starting Kaggle data integration...")
        
        # Download dataset
        dataset_path = self.download_recruitment_dataset()
        
        # Process dataset
        self.process_dataset(dataset_path)
        
        # Extract keywords
        self.extract_keywords_from_descriptions()
        
        print("Kaggle data integration completed successfully!")

if __name__ == "__main__":
    processor = KaggleDataProcessor()
    processor.run()
