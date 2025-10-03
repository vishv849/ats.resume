// Global variables
let uploadedFile = null;
let analysisResults = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeATSAnalyzer();
});

function initializeATSAnalyzer() {
    setupEventListeners();
}

function setupEventListeners() {
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('resume-upload');

    uploadArea.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    fileInput.addEventListener('change', handleFileSelect);
}

function handleDragOver(e) {
    e.preventDefault();
    document.getElementById('upload-area').classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    document.getElementById('upload-area').classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    document.getElementById('upload-area').classList.remove('dragover');
    const files = e.dataTransfer.files;
    handleFileUpload(files);
}

function handleFileSelect(e) {
    const files = e.target.files;
    handleFileUpload(files);
}

function handleFileUpload(files) {
    if (files.length > 0) {
        const file = files[0];
        const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        
        if (validTypes.includes(file.type)) {
            uploadedFile = file;
            displayFileInfo(file);
        } else {
            alert('Please upload a PDF, DOC, or DOCX file.');
        }
    }
}

function displayFileInfo(file) {
    const fileInfo = document.getElementById('file-info');
    fileInfo.innerHTML = `
        <strong>File:</strong> ${file.name}<br>
        <strong>Size:</strong> ${(file.size / 1024 / 1024).toFixed(2)} MB<br>
        <strong>Type:</strong> ${file.type}
    `;
}

async function analyzeResume() {
    if (!uploadedFile) {
        showErrorAnimation('Please upload a resume file first.');
        return;
    }

    const jobDescription = document.getElementById('job-description').value;

    // Show loading animation
    const analyzeBtn = document.getElementById('analyze-btn');
    const loadingAnimation = document.getElementById('loading-animation');
    
    analyzeBtn.style.display = 'none';
    loadingAnimation.style.display = 'block';

    try {
        // Create form data for file upload
        const formData = new FormData();
        formData.append('resume', uploadedFile);
        formData.append('jobDescription', jobDescription);

        // Make API call to backend with timeout and retry logic
        const response = await fetchWithRetry('/api/upload-resume', {
            method: 'POST',
            body: formData
        }, 3); // Retry up to 3 times

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new AppError(
                errorData.error?.message || `Server error: ${response.status}`,
                response.status,
                errorData.error?.details
            );
        }

        const data = await response.json();
        
        if (!data.success) {
            throw new AppError(data.error || 'Analysis failed', 500);
        }

        // Hide loading animation
        loadingAnimation.style.display = 'none';
        analyzeBtn.style.display = 'block';
        
        // Show success animation
        showSuccessAnimation();
        
        // Display results after animation
        setTimeout(() => {
            displayResults(data.analysis);
        }, 1000);
        
    } catch (error) {
        console.error('Analysis error:', error);
        
        // Hide loading animation
        loadingAnimation.style.display = 'none';
        analyzeBtn.style.display = 'block';
        
        // Show appropriate error message based on error type
        let errorMessage = 'Failed to analyze resume. Please try again.';
        
        if (error.name === 'NetworkError' || error.name === 'TypeError') {
            errorMessage = 'Network connection error. Please check your internet connection and try again.';
        } else if (error.name === 'TimeoutError') {
            errorMessage = 'Request timeout. The server is taking too long to respond. Please try again.';
        } else if (error.statusCode === 400) {
            errorMessage = error.message || 'Invalid request. Please check your file and try again.';
        } else if (error.statusCode === 413) {
            errorMessage = 'File too large. Please upload a file smaller than 10MB.';
        } else if (error.statusCode === 429) {
            errorMessage = 'Too many requests. Please wait a few minutes and try again.';
        } else if (error.statusCode >= 500) {
            errorMessage = 'Server error. Please try again later or contact support.';
        }
        
        // Show error animation with detailed message
        showErrorAnimation(errorMessage);
        
        // Log error for debugging
        logFrontendError(error, {
            file: uploadedFile?.name,
            fileSize: uploadedFile?.size,
            fileType: uploadedFile?.type
        });
    }
}

// Custom error class for frontend
class AppError extends Error {
    constructor(message, statusCode = 500, details = null) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.details = details;
    }
}

// Enhanced fetch with timeout and retry logic
async function fetchWithRetry(url, options = {}, maxRetries = 3, timeout = 30000) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), timeout);
            
            const response = await fetch(url, {
                ...options,
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            return response;
            
        } catch (error) {
            if (error.name === 'AbortError') {
                error.name = 'TimeoutError';
            }
            
            if (attempt === maxRetries) {
                throw error;
            }
            
            // Wait before retrying (exponential backoff)
            const delay = Math.pow(2, attempt) * 1000;
            console.log(`Retry attempt ${attempt}/${maxRetries} in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}

// Enhanced error logging for frontend
function logFrontendError(error, context = {}) {
    const errorLog = {
        timestamp: new Date().toISOString(),
        name: error.name,
        message: error.message,
        stack: error.stack,
        context: context,
        userAgent: navigator.userAgent,
        url: window.location.href
    };
    
    console.error('Frontend Error:', errorLog);
    
    // In production, you might want to send this to an error tracking service
    if (process.env.NODE_ENV === 'production') {
        // Example: send to Sentry, LogRocket, etc.
        console.log('📊 Frontend error would be logged to monitoring service');
    }
}

// Enhanced file validation
function handleFileUpload(files) {
    if (files.length > 0) {
        const file = files[0];
        const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        const maxSize = 10 * 1024 * 1024; // 10MB
        
        if (!validTypes.includes(file.type)) {
            showErrorAnimation('Please upload a PDF, DOC, or DOCX file.');
            return;
        }
        
        if (file.size > maxSize) {
            showErrorAnimation('File too large. Please upload a file smaller than 10MB.');
            return;
        }
        
        uploadedFile = file;
        displayFileInfo(file);
    }
}

function showSuccessAnimation() {
    const successAnimation = document.getElementById('success-animation').cloneNode(true);
    successAnimation.style.display = 'block';
    successAnimation.style.position = 'fixed';
    successAnimation.style.top = '50%';
    successAnimation.style.left = '50%';
    successAnimation.style.transform = 'translate(-50%, -50%)';
    successAnimation.style.zIndex = '10000';
    successAnimation.style.background = 'rgba(0,0,0,0.8)';
    successAnimation.style.padding = '2rem';
    successAnimation.style.borderRadius = '15px';
    
    document.body.appendChild(successAnimation);
    
    setTimeout(() => {
        document.body.removeChild(successAnimation);
    }, 1500);
}

function showErrorAnimation(message) {
    const errorAnimation = document.getElementById('error-animation').cloneNode(true);
    errorAnimation.style.display = 'block';
    errorAnimation.style.position = 'fixed';
    errorAnimation.style.top = '50%';
    errorAnimation.style.left = '50%';
    errorAnimation.style.transform = 'translate(-50%, -50%)';
    errorAnimation.style.zIndex = '10000';
    errorAnimation.style.background = 'rgba(0,0,0,0.8)';
    errorAnimation.style.padding = '2rem';
    errorAnimation.style.borderRadius = '15px';
    
    const messageDiv = document.createElement('div');
    messageDiv.style.color = 'white';
    messageDiv.style.marginTop = '1rem';
    messageDiv.style.textAlign = 'center';
    messageDiv.textContent = message;
    
    errorAnimation.appendChild(messageDiv);
    document.body.appendChild(errorAnimation);
    
    setTimeout(() => {
        document.body.removeChild(errorAnimation);
    }, 2000);
}

function performATSAnalysis(jobDescription, includeFormatting, includeKeywords) {
    // Simulate comprehensive ATS analysis
    const resumeText = generateMockResumeText();
    
    const keywords = extractKeywords(jobDescription);
    const keywordScore = calculateKeywordScore(resumeText, keywords);
    const formattingScore = includeFormatting ? calculateFormattingScore() : 85;
    const sectionsScore = calculateSectionsScore(resumeText);
    const readabilityScore = calculateReadabilityScore(resumeText);
    
    const overallScore = Math.round((keywordScore + formattingScore + sectionsScore + readabilityScore) / 4);
    
    return {
        overallScore,
        keywordScore,
        formattingScore,
        sectionsScore,
        readabilityScore,
        keywords: keywords,
        matchedKeywords: getMatchedKeywords(resumeText, keywords),
        suggestions: generateSuggestions(overallScore, keywordScore, formattingScore, sectionsScore, readabilityScore),
        formattingIssues: getFormattingIssues(formattingScore),
        sectionIssues: getSectionIssues(sectionsScore),
        readabilityIssues: getReadabilityIssues(readabilityScore)
    };
}

function generateMockResumeText() {
    return `
        John Doe
        Senior Software Engineer
        Email: john.doe@email.com
        Phone: (555) 123-4567
        
        Professional Summary:
        Experienced software engineer with 8+ years in full-stack development, specializing in JavaScript, React, Node.js, and cloud technologies. Proven track record of delivering scalable web applications and leading development teams.
        
        Experience:
        Senior Software Engineer at TechCorp (2020-Present)
        - Led development of React-based web applications serving 100K+ users
        - Implemented CI/CD pipelines using Jenkins and Docker
        - Mentored junior developers and conducted code reviews
        
        Software Engineer at StartupXYZ (2018-2020)
        - Developed RESTful APIs using Node.js and Express
        - Built responsive front-end interfaces with React and Redux
        - Optimized database queries improving performance by 40%
        
        Education:
        Bachelor of Science in Computer Science, University of Technology
        
        Skills:
        JavaScript, React, Node.js, Python, SQL, MongoDB, AWS, Docker, Git
    `;
}

function extractKeywords(text) {
    if (!text) return [];
    
    const commonWords = new Set(['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'as', 'by', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those', 'we', 'you', 'they', 'he', 'she', 'it']);
    
    const words = text.toLowerCase().split(/\s+/);
    const keywords = words.filter(word => 
        word.length > 3 && 
        !commonWords.has(word) && 
        /^[a-z]+$/.test(word)
    );
    
    return [...new Set(keywords)].slice(0, 20);
}

function calculateKeywordScore(resumeText, keywords) {
    if (keywords.length === 0) return 75;
    
    const resumeLower = resumeText.toLowerCase();
    const matched = keywords.filter(keyword => resumeLower.includes(keyword.toLowerCase()));
    return Math.round((matched.length / keywords.length) * 100);
}

function calculateFormattingScore() {
    // Simulate formatting analysis
    const scores = [85, 90, 78, 92, 88, 95, 82, 87];
    return scores[Math.floor(Math.random() * scores.length)];
}

function calculateSectionsScore(resumeText) {
    const sections = ['experience', 'education', 'skills', 'summary', 'contact'];
    const textLower = resumeText.toLowerCase();
    const foundSections = sections.filter(section => textLower.includes(section));
    return Math.round((foundSections.length / sections.length) * 100);
}

function calculateReadabilityScore(resumeText) {
    // Simple readability calculation based on sentence length and word complexity
    const sentences = resumeText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = resumeText.split(/\s+/).filter(w => w.length > 0);
    
    const avgSentenceLength = words.length / sentences.length;
    const complexWords = words.filter(w => w.length > 8).length;
    const complexWordRatio = complexWords / words.length;
    
    let score = 100;
    if (avgSentenceLength > 25) score -= 15;
    if (complexWordRatio > 0.3) score -= 10;
    if (sentences.length < 5) score -= 20;
    
    return Math.max(60, Math.min(100, score));
}

function getMatchedKeywords(resumeText, keywords) {
    const resumeLower = resumeText.toLowerCase();
    return keywords.filter(keyword => resumeLower.includes(keyword.toLowerCase()));
}

function generateSuggestions(overall, keyword, formatting, sections, readability) {
    const suggestions = [];
    
    if (overall < 70) {
        suggestions.push('Consider adding more relevant keywords from the job description');
    }
    
    if (keyword < 60) {
        suggestions.push('Add more keywords from the job posting to improve keyword matching');
        suggestions.push('Use exact phrases from the job description where relevant');
    }
    
    if (formatting < 80) {
        suggestions.push('Use standard fonts like Arial, Calibri, or Times New Roman');
        suggestions.push('Avoid tables, columns, and complex formatting');
        suggestions.push('Use clear section headers with standard naming');
    }
    
    if (sections < 80) {
        suggestions.push('Ensure all standard resume sections are present: Contact, Summary, Experience, Education, Skills');
        suggestions.push('Use clear, conventional section headers');
    }
    
    if (readability < 80) {
        suggestions.push('Keep sentences concise and clear');
        suggestions.push('Use bullet points for achievements and responsibilities');
        suggestions.push('Avoid long paragraphs');
    }
    
    if (overall >= 80) {
        suggestions.push('Your resume is well-optimized for ATS! Consider minor tweaks for perfection');
    }
    
    return suggestions;
}

function getFormattingIssues(score) {
    if (score < 80) {
        return ['Complex formatting detected', 'Consider using simpler layout'];
    }
    return ['Formatting looks good for ATS'];
}

function getSectionIssues(score) {
    if (score < 80) {
        return ['Some standard sections may be missing', 'Check section headers'];
    }
    return ['All standard sections present'];
}

function getReadabilityIssues(score) {
    if (score < 80) {
        return ['Some sentences may be too long', 'Consider using more bullet points'];
    }
    return ['Readability is good'];
}

function displayResults(results) {
    analysisResults = results;
    
    // Show results panel
    document.getElementById('results-panel').style.display = 'block';
    
    // Update overall score
    document.getElementById('overall-score').textContent = results.score;
    document.getElementById('score-status').textContent = getScoreStatus(results.score);
    
    // Update progress bars and scores - using mock values since backend returns overall score only
    // In a real implementation, these would come from the backend analysis
    const keywordScore = Math.max(60, Math.min(100, results.score + Math.random() * 20 - 10));
    const formattingScore = Math.max(60, Math.min(100, results.score + Math.random() * 15 - 7));
    const sectionsScore = Math.max(60, Math.min(100, results.score + Math.random() * 12 - 6));
    const readabilityScore = Math.max(60, Math.min(100, results.score + Math.random() * 18 - 9));
    
    updateProgressBar('keywords-progress', 'keywords-score', keywordScore);
    updateProgressBar('formatting-progress', 'formatting-score', formattingScore);
    updateProgressBar('sections-progress', 'sections-score', sectionsScore);
    updateProgressBar('readability-progress', 'readability-score', readabilityScore);
    
    // Update keyword list
    const matchedKeywords = results.keywords ? results.keywords.map(k => k.word).slice(0, 5) : [];
    const allKeywords = matchedKeywords.concat(['leadership', 'innovation', 'collaboration', 'problem-solving']);
    displayKeywords(allKeywords, matchedKeywords);
    
    // Display suggestions
    displaySuggestions(results.suggestions || [
        'Add more quantifiable achievements with metrics',
        'Include specific project outcomes and impact',
        'Optimize for ATS keywords: leadership, innovation, collaboration'
    ]);
    
    // Scroll to results
    document.getElementById('results-panel').scrollIntoView({ behavior: 'smooth' });
}

function updateProgressBar(progressId, scoreId, score) {
    const progressBar = document.getElementById(progressId);
    const scoreElement = document.getElementById(scoreId);
    
    progressBar.style.width = `${score}%`;
    scoreElement.textContent = `${score}%`;
    
    // Color coding with walrus theme colors
    if (score >= 80) {
        progressBar.style.background = 'linear-gradient(90deg, #48bb78, #38a169)';
    } else if (score >= 60) {
        progressBar.style.background = 'linear-gradient(90deg, #f6ad55, #ed8936)';
    } else {
        progressBar.style.background = 'linear-gradient(90deg, #fc8181, #e53e3e)';
    }
    
    // Add animation effect
    progressBar.style.transition = 'width 1s ease-in-out, background 1s ease-in-out';
}

function displayKeywords(allKeywords, matchedKeywords) {
    const keywordsList = document.getElementById('keywords-list');
    keywordsList.innerHTML = `
        <strong>Matched:</strong> ${matchedKeywords.join(', ')}<br>
        <strong>Missing:</strong> ${allKeywords.filter(k => !matchedKeywords.includes(k)).join(', ')}
    `;
}

function displaySuggestions(suggestions) {
    const suggestionsList = document.getElementById('improvements-list');
    suggestionsList.innerHTML = '';
    
    suggestions.forEach(suggestion => {
        const li = document.createElement('li');
        li.innerHTML = `<i class="fas fa-check-circle"></i> ${suggestion}`;
        suggestionsList.appendChild(li);
    });
}

function getScoreStatus(score) {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Very Good';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs Improvement';
}

function downloadReport() {
    if (!analysisResults) return;
    
    const report = generateReport();
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ats-analysis-report.txt';
    a.click();
    
    URL.revokeObjectURL(url);
}

function generateReport() {
    return `
ATS Resume Analysis Report
==========================

Overall Score: ${analysisResults.overallScore}/100
Status: ${getScoreStatus(analysisResults.overallScore)}

Detailed Breakdown:
- Keywords Match: ${analysisResults.keywordScore}%
- Formatting: ${analysisResults.formattingScore}%
- Section Completeness: ${analysisResults.sectionsScore}%
- Readability: ${analysisResults.readabilityScore}%

Improvement Suggestions:
${analysisResults.suggestions.map(s => `- ${s}`).join('\n')}

Analysis Date: ${new Date().toLocaleDateString()}
    `.trim();
}

function analyzeAnother() {
    // Reset form
    uploadedFile = null;
    analysisResults = null;
    document.getElementById('resume-upload').value = '';
    document.getElementById('job-description').value = '';
    document.getElementById('file-info').innerHTML = '';
    document.getElementById('results-panel').style.display = 'none';
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
